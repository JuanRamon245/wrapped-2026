import {
  BoxGeometry, CanvasTexture, Color, DirectionalLight, Mesh, MeshBasicMaterial, Object3D, BackSide, NeutralToneMapping, PMREMGenerator,
  PerspectiveCamera, Scene, SRGBColorSpace, Texture, WebGLRenderer, BufferGeometry, Material, NoColorSpace,
} from 'three';
import { Lateral } from '../gestos';
import { pocoMovimiento } from '../modelo';

/** Un objeto 3D listo para enseñar. `ancho` y `alto` son lo que tiene que caber en el hueco. */
export interface Pieza {
  grupo: Object3D;
  ancho: number;
  alto: number;
  lateral: Lateral;
  anima(t: number, dt: number): void;
}

const FOV = 26;
let r: WebGLRenderer | null = null;
let entorno: Texture | null = null;

/** Un estudio de fotos en pequeño: focos blancos y de colores que se reflejan en las piezas. */
function estudio(render: WebGLRenderer): Texture {
  const sala = new Scene(), caja = new BoxGeometry();
  const pon = (color: string, fuerza: number, pos: [number, number, number], tam: [number, number, number]) => {
    const m = new Mesh(caja, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(fuerza) }));
    m.position.set(...pos);
    m.scale.set(...tam);
    sala.add(m);
  };
  sala.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: '#4a4560', side: BackSide })));
  pon('#ffffff', 9, [0, 8, 3], [9, 0.2, 5]);
  pon('#fff6ea', 5, [-3, 2.5, 9], [4, 5, 0.2]);
  pon('#8d7cff', 7, [-9, 0, 1], [0.2, 9, 3]);
  pon('#8ff5e6', 5, [9, 1, 2], [0.2, 8, 2.5]);
  pon('#ff9fd0', 3, [4, -3, 8], [2, 3, 0.2]);
  pon('#ffc46e', 3, [0, -8, 4], [8, 0.2, 3]);
  const pmrem = new PMREMGenerator(render), mapa = pmrem.fromScene(sala, 0.02).texture;
  pmrem.dispose();
  libera(sala);
  return mapa;
}

export function libera(raiz: Object3D): void {
  raiz.traverse((o) => {
    const m = o as Mesh;
    (m.geometry as BufferGeometry | undefined)?.dispose();
    for (const mat of ([] as Material[]).concat(m.material ?? [])) {
      for (const v of Object.values(mat)) if (v instanceof Texture) v.dispose();
      mat.dispose();
    }
  });
}

/** Enseña una pieza dentro de `hueco` y devuelve cómo quitarla. Todas comparten el mismo lienzo. */
export function muestra(hueco: HTMLElement, pieza: Pieza): () => void {
  if (!r) {
    r = new WebGLRenderer({ antialias: true, alpha: true });
    r.toneMapping = NeutralToneMapping;
    r.domElement.setAttribute('aria-hidden', 'true');
    // Si el móvil retira los gráficos al cambiar de aplicación, los reflejos hay que volver a calcularlos.
    r.domElement.addEventListener('webglcontextrestored', () => { entorno = null; });
  }
  const render = r, lienzo = render.domElement;
  const escena = new Scene(), camara = new PerspectiveCamera(FOV, 1, 0.1, 60), foco = new DirectionalLight('#ffffff', 1.4);
  foco.position.set(-2, 4, 6);
  escena.add(pieza.grupo, foco);
  lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:none;pointer-events:none';
  hueco.appendChild(lienzo);

  let vivo = true, id = 0, antes = 0, inicio = 0, nitidez = Math.min(devicePixelRatio, 2), cuenta = 0, gasto = 0;
  const mide = () => {
    const w = hueco.clientWidth, h = hueco.clientHeight;
    if (!w || !h) return;
    render.setPixelRatio(nitidez);
    render.setSize(w, h, false);
    camara.aspect = w / h;
    const tan = Math.tan((FOV * Math.PI) / 360);
    camara.position.z = Math.max(pieza.alto / 2 / tan, pieza.ancho / 2 / (tan * camara.aspect)) + 0.4;
    camara.updateProjectionMatrix();
  };
  const paso = (t: number) => {
    if (!vivo) return;
    id = requestAnimationFrame(paso);
    if (render.getContext().isContextLost()) return;
    escena.environment = entorno ??= estudio(render);
    inicio ||= t;
    const dt = Math.min(0.05, (t - (antes || t)) / 1000);
    // Si el móvil no llega ni a 26 fotogramas por segundo, tras los 40 primeros se baja la nitidez en lugar de ir a tirones.
    if (antes && cuenta < 40) { gasto += t - antes; if (++cuenta === 40 && gasto / 40 > 38 && nitidez > 1.2) { nitidez = 1.2; mide(); } }
    antes = t;
    pieza.anima(pocoMovimiento() ? 0 : (t - inicio) / 1000, dt);
    render.render(escena, camara);
  };
  const vigia = new ResizeObserver(mide);
  vigia.observe(hueco);
  mide();
  escena.environment = entorno ??= estudio(render);
  // Se prepara todo antes de enseñarlo, para que la pantalla no dé un tirón.
  void render.compileAsync(escena, camara).catch(() => undefined).then(() => {
    if (!vivo) return;
    lienzo.style.transition = 'opacity .45s';
    lienzo.style.opacity = '1';
    id = requestAnimationFrame(paso);
  });
  return () => {
    vivo = false;
    cancelAnimationFrame(id);
    vigia.disconnect();
    if (lienzo.parentNode === hueco) lienzo.remove();
    escena.environment = null;
    libera(escena);
  };
}

/** Una textura dibujada a mano. `datos` es para mapas que no son color (brillo, relieve…). */
export function dibujo(w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void, datos = false): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = datos ? NoColorSpace : SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Azar que sale siempre igual, para que los dibujos no cambien de una vez a otra. */
export function dado(semilla: number): () => number {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Gira con el dedo, con inercia, y se para en múltiplos de `paso` (media vuelta para ver el reverso). */
export class Giro implements Lateral {
  angulo = 0;
  velocidad = 0;
  private meta = 0;
  private base: number | null = null;
  constructor(private readonly paso: number) {}
  sigue(dx: number): void { this.base ??= this.angulo; this.angulo = this.base + dx * 0.0115; this.velocidad = 0; }
  suelta(hacia: -1 | 0 | 1, v: number): void {
    const desde = this.base ?? this.angulo;
    this.base = null;
    this.velocidad = v * 11;
    this.meta = Math.round((this.angulo + v * 2.2) / this.paso) * this.paso;
    const quieto = Math.round(desde / this.paso) * this.paso;
    if (hacia && this.meta === quieto) this.meta += hacia * this.paso;
  }
  vuelta(): void { this.meta += this.paso; }
  anima(dt: number): void {
    if (this.base !== null) return;
    this.velocidad += ((this.meta - this.angulo) * 42 - this.velocidad * 9) * dt;
    this.angulo += this.velocidad * dt;
  }
}
