import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { Fondo as TipoFondo, pocoMovimiento } from './modelo';
import { PALETAS, rgb } from './paletas';

/** Una pantalla visible: `arriba` es dónde empieza, en alturas de pantalla (0 = encajada, 1 = justo debajo). */
export interface Capa { fondo: TipoFondo; paleta: string; arriba: number; desde: number }

const CABECERA = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform float uT, uEdad, uArriba; uniform vec3 uP[6];
float azar(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y); }
mat2 giro(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec3 mapa(float v){ float x=clamp(v,0.,1.)*5.; vec3 c=uP[0];
  c=mix(c,uP[1],smoothstep(0.,1.,x)); c=mix(c,uP[2],smoothstep(1.,2.,x)); c=mix(c,uP[3],smoothstep(2.,3.,x));
  c=mix(c,uP[4],smoothstep(3.,4.,x)); return mix(c,uP[5],smoothstep(4.,5.,x)); }
`;
const PIE = /* glsl */ `
void main(){
  vec2 f=gl_FragCoord.xy/uRes; vec2 uv=vec2((f.x-.5)*uRes.x/uRes.y, .5-(1.-f.y-uArriba));
  vec3 c=pinta(uv);
  c+=(azar(gl_FragCoord.xy+fract(uT)*61.)-.5)*.055;
  gl_FragColor=vec4(c,1.);
}`;
const plano = (cuerpo: string) => `float campo(vec2 uv){${cuerpo}}
vec3 pinta(vec2 uv){ return mapa(campo(uv)*smoothstep(0.,1.4,uEdad)); }`;

const DIBUJOS: Record<TipoFondo, string> = {
  nada: plano('return 0.;'),
  bordes: plano(`float d=length(uv*vec2(1.5,.95)); return .22*smoothstep(.3,.8,d)*(.4+ruido(uv*2.5+uT*.12));`),
  anillos: plano(`float r=length(uv*vec2(1.7,1.)); float a=abs(uv.y)/max(r,.001);
    float b=.5+.5*cos((r-uT*.02)*66.); float borde=smoothstep(.2,.53,r);
    return pow(b,1.1)*pow(a,mix(7.,3.2,borde))*(.14+1.05*borde)*smoothstep(.17,.27,r);`),
  rayas: plano(`vec2 q=giro(.52)*uv; float s=sign(uv.y)*3.7;
    float n=ruido(q*vec2(2.6,9.5)+vec2(uT*.1,s)); float m=ruido(q*vec2(5.,17.)-vec2(uT*.08,s));
    float lado=smoothstep(.12,.45,abs(uv.y)+(ruido(uv*4.+s+uT*.04)-.5)*.2);
    return smoothstep(.22,.9,n*.72+m*.34)*lado*1.1;`),
  ondas: plano(`float s=uv.y>0.?1.:-1.; vec2 q=giro(s*.35)*(uv-vec2(-.16*s,.66*s));
    float d=length(q*vec2(.62,1.25))+(ruido(uv*3.+uT*.06)-.5)*.05;
    float b=.5+.5*cos(d*34.-uT*.45); return (.18+.85*b)*smoothstep(.15,.46,abs(uv.y)+uv.x*s*.12);`),
  halo: plano(`float d=length(uv*vec2(1.35,.95)); return .27*smoothstep(.16,.62,d)*(.25+1.05*ruido(uv*2.3+vec2(uT*.1,-uT*.07)));`),
  portal: plano(`vec2 p=abs(uv)-vec2(.0,.235); float d=length(vec2(p.x,max(p.y,0.)))-.178;
    if(d<0.) return .52*exp(d*95.)+.10*exp(d*22.);
    float n=ruido(giro(.5)*uv*3.+uT*.12); return .52*exp(-d*60.)+smoothstep(.0,.09,d)*(.5+.5*cos(d*30.-uT*.8+n*4.))*(.45+.6*n);`),
  remolino: plano(`vec2 p=giro(.12)*(uv-vec2(0.,.12))*vec2(1.25,3.3); float r=length(p); float a=atan(p.y,p.x);
    float b=.5+.5*cos(a-r*17.+uT*.6+ruido(uv*4.+uT*.05)*1.4); return b*smoothstep(.95,.35,r)*(.18+.62*smoothstep(.05,.5,r));`),
  estelas: plano(`float a=atan(uv.y,uv.x)/6.2832; float r=length(uv*vec2(1.25,1.)); float v=.17*smoothstep(.18,.75,r);
    for(int k=0;k<3;k++){ float fk=float(k); float N=13.+fk*6.; float x=a*N+fk*.37+.5; float id=mod(floor(x),N); float fx=abs(fract(x)-.5);
      float z=azar(vec2(id,fk+2.)); float t=fract(z*7.+uT*(.1+.12*z)); float ini=pow(t,1.7)*.95+.05; float lar=.03+.3*t;
      float h=(r-ini)/lar; float forma=smoothstep(0.,.3,h)*smoothstep(1.,.72,h);
      v+=forma*smoothstep(.2*(.35+.65*h),.0,fx)*(.35+.6*t)*step(.35,z); }
    return min(v,.88);`),
};

@Component({
  selector: 'app-fondo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<canvas #lienzo aria-hidden="true"></canvas>',
  styles: ':host,canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
})
export class FondoAnimado {
  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly programas = new Map<TipoFondo, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> } | null>();
  private gl: WebGLRenderingContext | null = null;
  /** Lo que se ve ahora mismo; de entrada, los anillos de la portada. */
  capas: Capa[] = [{ fondo: 'anillos', paleta: 'violeta', arriba: 0, desde: performance.now() }];

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.lienzo().nativeElement;
      this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
      if (!this.gl) return;
      this.prepara();
      canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
      canvas.addEventListener('webglcontextrestored', () => { this.programas.clear(); this.prepara(); });
      const quieto = pocoMovimiento();
      let id = 0;
      const pinta = (t: number) => { this.pinta(quieto ? 4000 : t, t); id = requestAnimationFrame(pinta); };
      id = requestAnimationFrame(pinta);
      destruir.onDestroy(() => cancelAnimationFrame(id));
    });
  }

  private prepara(): void {
    const gl = this.gl!;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.SCISSOR_TEST);
  }

  private programa(tipo: TipoFondo) {
    if (this.programas.has(tipo)) return this.programas.get(tipo)!;
    const gl = this.gl!;
    const p = gl.createProgram()!;
    const pon = (clase: number, texto: string) => {
      const s = gl.createShader(clase)!;
      gl.shaderSource(s, texto);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(`Fondo ${tipo}:`, gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    };
    pon(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }');
    pon(gl.FRAGMENT_SHADER, CABECERA + DIBUJOS[tipo] + PIE);
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ['uRes', 'uT', 'uEdad', 'uArriba', 'uP']) u[n] = gl.getUniformLocation(p, n);
    const listo = gl.getProgramParameter(p, gl.LINK_STATUS) ? { p, u } : null;
    this.programas.set(tipo, listo);
    return listo;
  }

  /** Compila por adelantado el fondo de la pantalla siguiente para que no dé un tirón al entrar. */
  adelanta(tipo: TipoFondo): void {
    if (this.gl && !this.gl.isContextLost()) this.programa(tipo);
  }

  private pinta(t: number, ahora: number): void {
    const gl = this.gl!;
    // Al salir a otra aplicación el móvil puede retirar los gráficos; se espera a que los devuelva.
    if (gl.isContextLost()) return;
    const c = gl.canvas as HTMLCanvasElement;
    const escala = Math.min(devicePixelRatio, 1.25);
    const w = Math.round(c.clientWidth * escala), h = Math.round(c.clientHeight * escala);
    if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h);
    for (const capa of this.capas) {
      const y0 = Math.max(0, capa.arriba), y1 = Math.min(1, capa.arriba + 1);
      if (y1 <= y0) continue;
      const listo = this.programa(capa.fondo);
      if (!listo) continue;
      const base = Math.round((1 - y1) * h);
      gl.scissor(0, base, w, Math.round((1 - y0) * h) - base);
      gl.useProgram(listo.p);
      gl.uniform2f(listo.u['uRes'], w, h);
      gl.uniform1f(listo.u['uT'], (t / 1000) % 1000);
      gl.uniform1f(listo.u['uEdad'], Math.max(0, ahora - capa.desde) / 1000);
      gl.uniform1f(listo.u['uArriba'], capa.arriba);
      gl.uniform3fv(listo.u['uP'], (PALETAS[capa.paleta] ?? PALETAS['violeta']).flatMap(rgb));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
}
