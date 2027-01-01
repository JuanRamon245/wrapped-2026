import {
  BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NearestFilter, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3, Euler, Color, Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Giro, Pieza, dado, dibujo } from './taller';

// Lo que echan en la tele, en píxeles gordos. Cada letra es un color.
const TINTA: Record<string, string> = { r: '#ff4f7b', R: '#c81f55', w: '#ffffff', v: '#8ff5a0', a: '#ffd35a', n: '#ff8a3c' };
const CORAZON = ['..rr...rr..', '.rwrr.rrrr.', 'rwrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrR', '.rrrrrrrrR.', '..rrrrrrR..', '...rrrrR...', '....rrR....', '.....R.....'];
const MARCIANO = ['..v.....v..', '...v...v...', '..vvvvvvv..', '.vv.vvv.vv.', 'vvvvvvvvvvv', 'v.vvvvvvv.v', 'v.v.....v.v', '...vv.vv...'];
const ESPADA = ['.........ww', '........www', '.......www.', '......www..', 'a....www...', 'aa..www....', '.aawww.....', '..aaw......', '.nnaa......', 'nn..aa.....'];

function pinta(c: CanvasRenderingContext2D, t: number): void {
  const W = 64, H = 48, turno = Math.floor(t / 2.6) % 4;
  c.fillStyle = ['#2a1160', '#0b1a3c', '#3c1030', '#101010'][turno];
  c.fillRect(0, 0, W, H);
  const azar = dado(7 + turno);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 22; i++) { const x = azar() * W, y = azar() * H; if ((i + Math.floor(t * 3)) % 5) c.fillRect((x + (turno === 1 ? t * 6 : 0)) % W | 0, y | 0, 1, 1); }
  const pon = (filas: string[], x: number, y: number, k: number) => filas.forEach((f, j) => [...f].forEach((l, i) => {
    if (l === '.') return;
    c.fillStyle = TINTA[l];
    c.fillRect(x + i * k, y + j * k, k, k);
  }));
  if (turno === 0) { const k = Math.floor(t * 3) % 2 ? 3 : 4; pon(CORAZON, 32 - 5.5 * k | 0, 24 - 5 * k | 0, k); }
  if (turno === 1) for (let i = 0; i < 6; i++) pon(MARCIANO, 5 + (i % 3) * 19 + Math.round(Math.sin(t * 2) * 3), 5 + Math.floor(i / 3) * 13, 1);
  if (turno === 1) { pon(CORAZON, 27, 36, 1); c.fillStyle = '#ffd35a'; c.fillRect(32, 34 - ((t * 24) % 30 | 0), 1, 3); }
  if (turno === 2) { const y = Math.round(Math.sin(t * 5) * 2); pon(ESPADA, 21, 9 + y, 3); }
  if (turno === 3) {
    c.fillStyle = '#fff'; c.font = '700 9px ui-monospace,monospace'; c.textAlign = 'center';
    c.fillText('¿SEGUÍS', 32, 16); c.fillText('AHÍ?', 32, 26);
    if (Math.floor(t * 2.5) % 2) { c.fillStyle = '#ff4f7b'; c.fillRect(22, 32, 20, 9); c.fillStyle = '#fff'; c.fillText('SÍ', 32, 40); }
  }
}

/** Una tele antigua con videojuegos, un cubo de palomitas, un mando y un dado de rol. Todo flota y se puede girar. */
export function tele(): Pieza {
  const grupo = new Group(), giro = new Giro(Math.PI * 2);
  const plastico = (color: string, mas = {}) => new MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, iridescence: 0.7, iridescenceIOR: 1.5, ...mas });
  const pon = (g: BufferGeometry, m: Material, x = 0, y = 0, z = 0, padre: Group = grupo) => { const o = new Mesh(g, m); o.position.set(x, y, z); padre.add(o); return o; };

  const morado = plastico('#6a45f0'), oscuro = plastico('#1b1530', { iridescence: 0.3 }), metal = new MeshStandardMaterial({ color: '#e9e4ff', metalness: 1, roughness: 0.18 });
  const naranja = plastico('#ff9a4a'), menta = plastico('#7df0cf'), rosa = plastico('#ff5f95');
  pon(new RoundedBoxGeometry(2.3, 1.62, 0.95, 6, 0.2), morado, 0, 0.12);
  pon(new RoundedBoxGeometry(1.72, 1.3, 0.2, 5, 0.1), oscuro, -0.2, 0.12, 0.42);
  // La pantalla, un poco abombada como las de antes.
  const pantalla = new PlaneGeometry(1.5, 1.1, 16, 12), pp = pantalla.attributes['position'];
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / 0.75, y = pp.getY(i) / 0.55; pp.setZ(i, 0.07 * (1 - x * x) * (1 - y * y)); }
  pantalla.computeVertexNormals();
  const imagen: CanvasTexture = dibujo(64, 48, (c) => pinta(c, 0));
  imagen.magFilter = NearestFilter;
  imagen.generateMipmaps = false;
  pon(pantalla, new MeshBasicMaterial({ map: imagen, toneMapped: false }), -0.2, 0.12, 0.525);
  const cristal = pon(pantalla.clone(), new MeshPhysicalMaterial({ color: '#000', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1 }), -0.2, 0.12, 0.532);
  cristal.renderOrder = 1;
  for (const [y, m] of [[0.52, naranja], [0.16, menta]] as const) { const b = pon(new CylinderGeometry(0.115, 0.13, 0.12, 28), m, 0.9, y, 0.5); b.rotation.x = Math.PI / 2; pon(new BoxGeometry(0.025, 0.02, 0.16), oscuro, 0.9, y + 0.05, 0.52); }
  for (let i = 0; i < 5; i++) pon(new RoundedBoxGeometry(0.26, 0.03, 0.05, 2, 0.012), oscuro, 0.9, -0.12 - i * 0.075, 0.47);
  for (const s of [-1, 1]) {
    const pata = pon(new CylinderGeometry(0.075, 0.04, 0.42, 16), naranja, s * 0.78, -0.86, 0);
    pata.rotation.z = s * 0.24;
    const vara = pon(new CylinderGeometry(0.018, 0.024, 0.95, 10), metal, s * 0.3, 1.32, 0);
    vara.rotation.z = -s * 0.52;
    pon(new SphereGeometry(0.065, 20, 14), rosa, s * 0.545, 1.74, 0);
  }
  pon(new SphereGeometry(0.2, 24, 12, 0, 7, 0, Math.PI / 2), oscuro, 0, 0.9, 0);

  // Palomitas
  const cubo = new Group();
  cubo.position.set(0.98, -0.62, 0.78);
  cubo.rotation.set(0.12, -0.2, -0.08);
  grupo.add(cubo);
  const rayas = dibujo(512, 256, (c) => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff7ea' : '#ee2f4e'; c.fillRect(i * 32, 0, 32, 256); }
    for (const x of [128, 384]) { c.setTransform(0.7, 0, 0, 1, x * 0.3, 0); c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(x, 138, 52, 0, 7); c.fill(); c.fillStyle = '#ee2f4e'; c.beginPath(); c.moveTo(x, 172); c.bezierCurveTo(x - 62, 128, x - 22, 92, x, 122); c.bezierCurveTo(x + 22, 92, x + 62, 128, x, 172); c.fill(); }
  });
  pon(new CylinderGeometry(0.43, 0.31, 0.82, 40, 1, true, -Math.PI / 2), new MeshPhysicalMaterial({ map: rayas, roughness: 0.45, clearcoat: 0.5, side: DoubleSide }), 0, 0, 0, cubo);
  const borde = pon(new TorusGeometry(0.43, 0.018, 10, 44), new MeshStandardMaterial({ color: '#fff7ea', roughness: 0.4 }), 0, 0.41, 0, cubo);
  borde.rotation.x = Math.PI / 2;
  pon(new SphereGeometry(0.4, 28, 10, 0, 7, 0, Math.PI / 2), new MeshStandardMaterial({ color: '#f3d493', roughness: 0.9 }), 0, 0.3, 0, cubo).scale.y = 0.55;
  const azar = dado(41), sitios: { p: Vector3; giro: Quaternion; k: number }[] = [];
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4, rr = 0.39 * Math.sqrt(i / 44);
    sitios.push({ p: new Vector3(Math.cos(a) * rr, 0.38 + 0.21 * (1 - (rr / 0.39) ** 2) + azar() * 0.05, Math.sin(a) * rr), giro: new Quaternion().setFromEuler(new Euler(azar() * 6, azar() * 6, azar() * 6)), k: 0.8 + azar() * 0.45 });
  }
  const BOLAS = [[0, 0, 0, 0.062], [0.055, 0.02, 0.01, 0.05], [-0.045, 0.035, 0.015, 0.052], [0.005, -0.03, 0.05, 0.048], [0, 0.045, -0.045, 0.045]];
  const maiz = new InstancedMesh(new IcosahedronGeometry(1, 2), new MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }), sitios.length * BOLAS.length);
  sitios.forEach((_, i) => BOLAS.forEach((_b, j) => maiz.setColorAt(i * BOLAS.length + j, new Color(j === 0 ? '#ffc65c' : i % 4 ? '#fff6dd' : '#ffe9b0'))));
  maiz.frustumCulled = false;
  cubo.add(maiz);
  const m = new Matrix4(), v = new Vector3(), esc = new Vector3(), q = new Quaternion(), eje = new Vector3(0.6, 0.3, 0.7).normalize();
  const coloca = (i: number, sube: number, gira: number) => {
    const s = sitios[i];
    q.setFromAxisAngle(eje, gira).multiply(s.giro);
    BOLAS.forEach(([x, y, z, rad], j) => {
      v.set(x, y, z).multiplyScalar(s.k).applyQuaternion(q).add(s.p);
      v.y += sube;
      maiz.setMatrixAt(i * BOLAS.length + j, m.compose(v, q, esc.setScalar(rad * s.k)));
    });
  };
  sitios.forEach((_, i) => coloca(i, 0, 0));

  // Mando
  const mando = new Group();
  grupo.add(mando);
  pon(new RoundedBoxGeometry(0.8, 0.42, 0.2, 5, 0.1), rosa, 0, 0, 0, mando);
  for (const s of [-1, 1]) {
    const asa = pon(new CapsuleGeometry(0.145, 0.24, 8, 20), rosa, s * 0.36, -0.14, 0, mando);
    asa.rotation.z = s * 0.42;
    const palo = pon(new CylinderGeometry(0.075, 0.06, 0.1, 24), oscuro, s * 0.15, -0.1, 0.12, mando);
    palo.rotation.x = Math.PI / 2;
  }
  pon(new RoundedBoxGeometry(0.2, 0.065, 0.06, 2, 0.02), oscuro, -0.27, 0.07, 0.1, mando);
  pon(new RoundedBoxGeometry(0.065, 0.2, 0.06, 2, 0.02), oscuro, -0.27, 0.07, 0.1, mando);
  ([[0.27, 0.14, menta], [0.27, 0, naranja], [0.2, 0.07, metal], [0.34, 0.07, morado]] as const).forEach(([x, y, mat]) => pon(new SphereGeometry(0.036, 16, 12), mat, x, y, 0.105, mando));

  // Dado de veinte caras
  const d20 = pon(new IcosahedronGeometry(0.27, 0), new MeshPhysicalMaterial({ color: '#2fd6b4', flatShading: true, roughness: 0.12, metalness: 0.15, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }));

  let visto = -1;
  return {
    grupo, ancho: 3.3, alto: 3.2, lateral: giro,
    anima(t, dt) {
      giro.anima(dt);
      const entra = 1 - Math.exp(-t * 3.2);
      grupo.scale.setScalar(t ? 0.55 + 0.45 * entra : 1);
      grupo.rotation.set(0.13 + Math.sin(t * 0.7) * 0.04, -0.3 + giro.angulo + Math.sin(t * 0.55) * 0.2, 0);
      grupo.position.y = -0.2 + Math.sin(t * 1.1) * 0.04;
      mando.position.set(-0.86, -0.72 + Math.sin(t * 1.3) * 0.05, 0.86);
      mando.rotation.set(-0.3 + Math.sin(t) * 0.08, 0.3, 0.26 + Math.sin(t * 0.9) * 0.08);
      d20.position.set(-1.16, 1.12 + Math.sin(t * 1.5) * 0.07, 0.35);
      d20.rotation.set(t * 0.5, t * 0.7, 0);
      // De vez en cuando salta una palomita.
      for (let k = 0; k < 3; k++) {
        const c = t * 0.62 + k / 3, f = c % 1, i = (Math.floor(c) * 7 + k * 13) % 26;
        if (t) coloca(i, f < 0.62 ? 2.2 * (f / 0.62) * (1 - f / 0.62) * 0.95 : 0, f < 0.62 ? f * 9 : 0);
      }
      maiz.instanceMatrix.needsUpdate = true;
      const fotograma = Math.floor(t * 10);
      if (fotograma !== visto) { visto = fotograma; pinta((imagen.image as HTMLCanvasElement).getContext('2d')!, t); imagen.needsUpdate = true; }
    },
  };
}
