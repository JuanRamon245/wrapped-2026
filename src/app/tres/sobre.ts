import {
  BackSide, BufferAttribute, BufferGeometry, ExtrudeGeometry, FrontSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape,
} from 'three';
import { Pieza, dado, dibujo } from './taller';

export interface DatosSobre { titulo: string; sello: string; detalle: string; numeros: string; carta: { nombre: string; foto: string | null }; rasgado(): void }
export interface PiezaSobre extends Pieza {
  /** El sobre sube desde abajo hasta el centro. */
  entra(): void;
  /** Rasga lo que quede y saca las cartas. Avisa cuando ya están fuera. */
  abre(fin: () => void): void;
}

const W = 1.42, H = 2.12, CIERRE = 0.15, CORTE = H / 2 - 0.215;
const PX = 1024, PY = Math.round((PX * H) / W);
type Tintas = { fondo: string; oro: string; rojo: string; claro: string };

/** Funda de cazador: negro mate, estampado en oro y rojo sangre. `color` a false dibuja el mapa de brillos. */
function funda(c: CanvasRenderingContext2D, d: DatosSobre, k: Tintas, color: boolean): void {
  const cx = PX / 2, cy = 622;
  c.fillStyle = k.fondo;
  c.fillRect(0, 0, PX, PY);
  if (color) {
    const g = c.createRadialGradient(cx, cy, 60, cx, cy, 760);
    g.addColorStop(0, '#5e0f12'); g.addColorStop(0.45, '#2a0809'); g.addColorStop(1, '#0d0b0c');
    c.fillStyle = g; c.fillRect(0, 0, PX, PY);
    const azar = dado(99);
    for (let i = 0; i < 9000; i++) { c.fillStyle = azar() > 0.5 ? '#ffffff09' : '#00000026'; c.fillRect(azar() * PX, azar() * PY, 1 + azar() * 5, 1 + azar() * 2); }
  }
  c.strokeStyle = c.fillStyle = k.oro;
  c.lineJoin = 'miter';
  const marco = (m: number, ancho: number) => { c.lineWidth = ancho; const e = 74, x1 = PX - m, y0 = 190 + m - 56, y1 = PY - 134 - m; c.beginPath(); c.moveTo(m + e, y0); c.lineTo(x1 - e, y0); c.lineTo(x1, y0 + e); c.lineTo(x1, y1 - e); c.lineTo(x1 - e, y1); c.lineTo(m + e, y1); c.lineTo(m, y1 - e); c.lineTo(m, y0 + e); c.closePath(); c.stroke(); };
  marco(56, 9); marco(80, 3);
  for (const [x, y] of [[92, 226], [PX - 92, 226], [92, PY - 226], [PX - 92, PY - 226]]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-13, -13, 26, 26); c.restore(); }

  // Emblema: una estrella dentro de un sol en llamas, el amuleto de los cazadores.
  c.save();
  c.translate(cx, cy);
  c.scale(0.88, 0.88);
  for (let i = 0; i < 16; i++) {
    c.save(); c.rotate((i * Math.PI) / 8);
    const l = i % 2 ? 330 : 386;
    c.beginPath(); c.moveTo(-46, -238); c.bezierCurveTo(-58, -290, 26, -300, -8, -l); c.bezierCurveTo(56, -330, 62, -276, 46, -238); c.closePath(); c.fill();
    c.restore();
  }
  c.beginPath(); c.arc(0, 0, 246, 0, 7); c.fill();
  c.fillStyle = k.rojo; c.beginPath(); c.arc(0, 0, 222, 0, 7); c.fill();
  const punta = (i: number, rr: number) => [Math.sin((i * 4 * Math.PI) / 5) * rr, -Math.cos((i * 4 * Math.PI) / 5) * rr] as const;
  c.lineJoin = 'round'; c.lineWidth = 25;
  c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(...punta(i, 206)); c.closePath(); c.stroke();
  c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 212, 0, 7); c.stroke();
  c.restore();

  // Título apretado a lo ancho, como un cartel antiguo.
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const linea = (t: string, y: number, alto: number, ancho: number, tinta: string) => {
    c.save(); c.font = `900 ${alto}px "Archivo Variable",Arial Black,sans-serif`; c.fillStyle = tinta;
    c.translate(cx, y); c.scale(ancho / c.measureText(t).width, 1); c.fillText(t, 0, 0); c.restore();
  };
  const [ultima, ...antes] = d.titulo.toUpperCase().split(' ').reverse();
  linea(antes.reverse().join(' '), 1078, 142, 740, k.claro);
  linea(ultima, 1234, 184, 330, k.oro);
  c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 200, 1168); c.lineTo(cx + s * 370, 1168); c.stroke(); }
  c.font = '800 34px "Figtree Variable",sans-serif'; c.fillStyle = k.claro;
  c.fillText(d.sello.toUpperCase(), cx, 266);
  c.font = '700 30px "Figtree Variable",sans-serif'; c.fillStyle = k.claro;
  c.fillText(`${d.detalle}  •  ${d.numeros}`, cx, 1290);
}

/** Relieve: el oro sobresale y los cierres van estriados. */
function relieve(c: CanvasRenderingContext2D, d: DatosSobre): void {
  funda(c, d, { fondo: '#707070', oro: '#c8c8c8', rojo: '#666', claro: '#a8a8a8' }, false);
  const alto = (CIERRE / H) * PY;
  for (const y0 of [0, PY - alto]) for (let y = 0; y < alto; y += 14) { c.fillStyle = '#3a3a3a'; c.fillRect(0, y0 + y, PX, 14); c.fillStyle = '#c9c9c9'; c.fillRect(0, y0 + y + 2, PX, 6); }
}

const mellas = Array.from({ length: 49 }, (_, i) => Math.sin(i * 12.9) * 0.008);

/** Una cara del sobre entre dos alturas: hinchada en el centro, plana y dentada en los cierres. */
function piel(y0: number, y1: number, ny: number, cara: 1 | -1): BufferGeometry {
  const nx = 48, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * W, u = (2 * x) / W;
    let y = y0 + ((y1 - y0) * j) / ny;
    if (Math.abs(y - CORTE) < 1e-6) y += mellas[i];
    if (Math.abs(Math.abs(y) - H / 2) < 1e-6) y -= Math.sign(y) * (i % 2) * 0.022;
    const dist = Math.max(0, H / 2 - CIERRE - Math.abs(y));
    const lleno = 1 - (1 - Math.min(1, dist / 0.6)) ** 2;
    let z = 0.15 * lleno * Math.max(0, 1 - u ** 4) ** 0.6;
    // Las arrugas nacen en los cierres y se pierden hacia el centro.
    z += 0.02 * Math.exp(-dist * 5) * Math.min(1, dist * 14) * (Math.sin(u * 17 + Math.sin(u * 5) * 2.5) + 0.5 * Math.sin(u * 31 + 1)) * (1 - u * u);
    z += 0.007 * lleno * Math.sin(u * 4 + y * 5) * Math.sin(y * 6 - u * 3) * (1 - u ** 4);
    pos.push(x, y, cara * (z + 0.002));
    uv.push(x / W + 0.5, y / H + 0.5);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, e = a + nx + 1, f = e + 1;
    if (cara > 0) idx.push(a, b, f, a, f, e); else idx.push(a, f, b, a, e, f);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const CW = 1.2, CH = 1.66, DENTRO = 0.86;
function naipes(d: DatosSobre): Group {
  const g = new Group(), s = new Shape(), a = CW / 2, b = CH / 2, r = 0.06, R = 0.45;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + R, b); s.quadraticCurveTo(-a, b, -a, b - R); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const geo = new ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 14 });
  const uv = geo.attributes['uv'], p = geo.attributes['position'];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CH + 0.5);
  const cara = dibujo(720, 1000, (c) => {
    const f = c.createRadialGradient(504, 40, 40, 504, 40, 1010);
    f.addColorStop(0, '#bdf3ff'); f.addColorStop(0.34, '#8f86f0'); f.addColorStop(0.62, '#5637d6'); f.addColorStop(0.92, '#7fb9c9'); f.addColorStop(1, '#b9d98a');
    c.fillStyle = f; c.fillRect(0, 0, 720, 1000);
    const n = c.createLinearGradient(0, 200, 260, 110); n.addColorStop(0, '#ffc46ecc'); n.addColorStop(1, '#ffc46e00');
    c.fillStyle = n; c.fillRect(0, 0, 720, 1000);
    c.fillStyle = '#ffffff2e'; c.fillRect(612, 0, 108, 1000);
    c.fillStyle = '#0d2436'; c.beginPath(); c.arc(285, 295, 238, 0, 7); c.fill();
    c.fillStyle = '#e6fbff'; c.font = '600 88px "Figtree Variable",sans-serif'; c.fillText(d.carta.nombre, 50, 780, 540); c.fillRect(50, 818, 500, 3);
  });
  if (d.carta.foto) {
    const im = new Image();
    im.onload = () => { const c = (cara.image as HTMLCanvasElement).getContext('2d')!; c.save(); c.beginPath(); c.arc(285, 295, 233, 0, 7); c.clip(); c.drawImage(im, 52, 62, 466, 466); c.restore(); cara.needsUpdate = true; };
    im.src = d.carta.foto;
  }
  const mat = new MeshPhysicalMaterial({ map: cara, roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.55 });
  for (let i = 0; i < 5; i++) { const m = new Mesh(geo, mat); m.position.set(i * 0.006, -i * 0.008, -i * 0.011); g.add(m); }
  return g;
}

export function sobre(d: DatosSobre): PiezaSobre {
  const grupo = new Group(), cuerpo = new Group(), tira = new Group(), cartas = naipes(d);
  const mapa = dibujo(PX, PY, (c) => funda(c, d, { fondo: '#0d0b0c', oro: '#f4bd55', rojo: '#7c0e14', claro: '#f7ead0' }, true));
  // En este mapa el verde es la aspereza y el azul lo metálico: el oro brilla y el resto es mate.
  const brillos = dibujo(PX, PY, (c) => funda(c, d, { fondo: 'rgb(0,150,26)', oro: 'rgb(0,62,255)', rojo: 'rgb(0,100,130)', claro: 'rgb(0,120,30)' }, false), true);
  const bulto = dibujo(PX, PY, (c) => relieve(c, d), true);
  const fuera = new MeshPhysicalMaterial({ map: mapa, metalnessMap: brillos, roughnessMap: brillos, metalness: 1, roughness: 1, bumpMap: bulto, bumpScale: 2.2, clearcoat: 0.28, clearcoatRoughness: 0.3, side: FrontSide });
  const dentro = new MeshStandardMaterial({ color: '#b9b3c9', metalness: 0.9, roughness: 0.4, side: BackSide });
  const geosTira: BufferGeometry[] = [];
  for (const cara of [1, -1] as const) {
    const abajo = piel(-H / 2, CORTE, 84, cara), arriba = piel(CORTE, H / 2, 10, cara);
    cuerpo.add(new Mesh(abajo, fuera), new Mesh(abajo, dentro));
    tira.add(new Mesh(arriba, fuera), new Mesh(arriba, dentro));
    geosTira.push(arriba);
  }
  const reposo = geosTira.map((g) => Float32Array.from(g.attributes['position'].array));
  cartas.position.set(0, 0.02, 0.02);
  cartas.scale.setScalar(DENTRO);
  cartas.visible = false;
  grupo.add(cuerpo, tira, cartas);

  /** Dobla hacia fuera el trozo de tira que ya se ha despegado. */
  const rasga = (p: number, lado: 1 | -1) => geosTira.forEach((g, k) => {
    const o = reposo[k], a = g.attributes['position'] as BufferAttribute, frente = -W / 2 + p * W * 1.04, C = 1.25;
    for (let i = 0; i < a.count; i++) {
      const x = o[i * 3] * lado, y = o[i * 3 + 1], z = o[i * 3 + 2], s = Math.max(0, frente - x), h = y - CORTE, g2 = s * C;
      a.setXYZ(i, lado * (s ? frente - Math.sin(g2) / C + h * Math.sin(g2) : x), CORTE + (s ? (1 - Math.cos(g2)) / C + h * Math.cos(g2) : h), z + s * s * 0.32);
    }
    a.needsUpdate = true;
    g.computeVertexNormals();
  });

  let y = -2.05, meta = -2.05, vel = 0, roto = 0, quiere = 0, lado: 1 | -1 = 1, pintado = 0;
  let abierto = -1, fin: (() => void) | null = null, ladea = 0, dedo = 0;
  return {
    grupo, ancho: 1.95, alto: 3.35,
    entra: () => (meta = 0.12),
    abre(alAcabar) { if (fin) return; fin = alAcabar; quiere = 1; meta = 0.12; cartas.visible = true; },
    lateral: {
      sigue(dx) {
        if (fin || meta < 0) return;
        if (Math.abs(dx) > 12 && quiere < 0.04) lado = dx > 0 ? 1 : -1;
        quiere = Math.min(0.96, Math.max(0, (dx * lado) / 230));
        dedo = Math.max(-1, Math.min(1, dx / 160));
      },
      suelta(hacia) {
        dedo = 0;
        if (fin || meta < 0) return;
        if (hacia || quiere > 0.42) d.rasgado(); else quiere = 0;
      },
    },
    anima(t, dt) {
      vel += ((meta - y) * 34 - vel * 9.5) * dt;
      y += vel * dt;
      roto += (quiere - roto) * Math.min(1, dt * (fin ? 9 : 22));
      if (Math.abs(roto - pintado) > 0.002) { rasga(roto, lado); pintado = roto; }
      ladea += (dedo - ladea) * Math.min(1, dt * 8);
      const calma = abierto < 0 ? 1 : Math.max(0, 1 - abierto * 3);
      grupo.position.y = y + Math.sin(t * 1.3) * 0.025 * calma;
      grupo.rotation.set((Math.sin(t * 0.8) * 0.07 - 0.03) * calma, (Math.sin(t * 0.65) * 0.34 + ladea * 0.25) * calma, Math.sin(t * 0.5) * 0.02 * calma);
      if (fin && abierto < 0 && roto > 0.985) abierto = 0;
      if (abierto < 0) return;
      const antes = abierto;
      abierto += dt;
      const s = abierto;
      tira.position.set(lado * s * 1.5, s * 1.9 - s * s * 1.6, s * 0.9);
      tira.rotation.z = -lado * s * 1.7;
      tira.visible = s < 1.1;
      // Primero cae el sobre, recto, y solo cuando ya no las tapa crecen las cartas hacia delante.
      const cae = Math.max(0, s - 0.15), suelto = Math.max(0, cae - 0.5);
      cuerpo.position.y = -(cae ** 2) * 8;
      cuerpo.rotation.set(suelto * 0.8, 0, lado * suelto * 0.6);
      const e = 1 - (1 - Math.min(1, Math.max(0, (s - 0.45) / 0.55))) ** 3;
      cartas.position.set(0, 0.02 + 0.28 * e, 0.02 + 0.1 * e);
      cartas.scale.setScalar(DENTRO + (1.22 - DENTRO) * e);
      if (antes < 1.05 && s >= 1.05) fin?.();
    },
  };
}
