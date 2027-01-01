import { BackSide, BufferAttribute, DoubleSide, FrontSide, Group, Mesh, MeshPhysicalMaterial, PlaneGeometry } from 'three';
import { Giro, Pieza, dado, dibujo } from './taller';

export interface DatosBillete {
  compania: string; clase: string; origen: string; destino: string; dia: string; mes: string; semana: string;
  pasajera: string; campos: [string, string][]; tampon: string; localizador: string; condiciones: string[];
}

const W = 1.3, H = 2.3, PX = 900, PY = Math.round((PX * H) / W), TALON = 0.215;
const TINTA = '#20202c', MARCA = '#5a1846', MONO = '"Courier New",ui-monospace,Menlo,monospace', PALO = '"Figtree Variable",Arial,sans-serif';

/** El contorno: esquinas gastadas, muescas y microperforado del talón, y el agujero que hace el revisor. */
function recorta(c: CanvasRenderingContext2D, espejo: boolean): void {
  const y = PY * (1 - TALON);
  c.globalCompositeOperation = 'destination-in';
  c.beginPath(); c.roundRect(2, 2, PX - 4, PY - 4, 26); c.fill();
  c.globalCompositeOperation = 'destination-out';
  for (const x of [0, PX]) { c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill(); }
  for (let x = 40; x < PX - 34; x += 21) { c.beginPath(); c.roundRect(x, y - 2.5, 11, 5, 2.5); c.fill(); }
  c.save(); c.translate(espejo ? PX * 0.13 : PX * 0.87, y - 78); c.rotate(espejo ? -0.2 : 0.2);
  c.beginPath(); c.moveTo(0, 27); c.bezierCurveTo(-50, -8, -20, -40, 0, -14); c.bezierCurveTo(20, -40, 50, -8, 0, 27); c.fill();
  c.restore();
  c.globalCompositeOperation = 'source-over';
}

function papel(c: CanvasRenderingContext2D, tono: string): void {
  c.fillStyle = tono;
  c.fillRect(0, 0, PX, PY);
  const azar = dado(31);
  for (let i = 0; i < 5200; i++) { c.fillStyle = azar() > 0.5 ? '#ffffff30' : '#7a5a2a12'; c.fillRect(azar() * PX, azar() * PY, 1 + azar() * 7, 1); }
}

/** Fondo de seguridad: ondas finísimas cruzadas, como en un billete de verdad. */
function guilloche(c: CanvasRenderingContext2D): void {
  c.lineWidth = 1.1;
  for (let k = 0; k < 46; k++) {
    c.strokeStyle = k % 2 ? '#d7668f66' : '#6a8fd266';
    c.beginPath();
    for (let x = 0; x <= PX; x += 9) { const y = 190 + k * 31 + Math.sin(x / 74 + k * 0.42) * 25 + Math.sin(x / 29 - k * 0.3) * 8; if (x) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
  }
}

/** Código cuadrado con diana en el centro, el que llevan los billetes de tren. Es de adorno: no se puede leer. */
function aztec(c: CanvasRenderingContext2D, x: number, y: number, lado: number, semilla: number): void {
  const n = 31, p = lado / n, azar = dado(semilla);
  c.fillStyle = '#fffdf6'; c.fillRect(x - p * 1.5, y - p * 1.5, lado + p * 3, lado + p * 3);
  c.fillStyle = TINTA;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = Math.max(Math.abs(i - 15), Math.abs(j - 15));
    if (a < 6 ? a % 2 === 0 : azar() > 0.5) c.fillRect(x + i * p, y + j * p, p + 0.4, p + 0.4);
  }
}

function barras(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const azar = dado(77);
  c.fillStyle = TINTA;
  for (let a = x; a < x + w - 8;) { const g = 2 + Math.floor(azar() * 4) * 2; c.fillRect(a, y, g, h); a += g + 3 + Math.floor(azar() * 3) * 2; }
}

function anverso(c: CanvasRenderingContext2D, d: DatosBillete): void {
  papel(c, '#fbf5e6');
  guilloche(c);
  const M = 52, D = PX - M;
  const pon = (t: string, x: number, y: number, letra: string, color = TINTA, lado: CanvasTextAlign = 'left', max = D - M) => { c.font = letra; c.fillStyle = color; c.textAlign = lado; c.fillText(t, x, y, max); };
  // Cabecera impresa de fábrica
  c.fillStyle = MARCA; c.fillRect(0, 0, PX, 146);
  c.fillStyle = '#e8772e'; c.fillRect(0, 146, PX, 13);
  c.fillStyle = '#fff'; c.save(); c.translate(M, 42);
  c.beginPath(); c.roundRect(0, 0, 88, 58, 18); c.fill();
  c.fillStyle = MARCA; c.beginPath(); c.roundRect(12, 11, 28, 20, 6); c.roundRect(48, 11, 28, 20, 6); c.fill();
  c.fillStyle = '#e8772e'; for (const x of [20, 68]) { c.beginPath(); c.arc(x, 45, 6, 0, 7); c.fill(); }
  c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(-6, 72); c.lineTo(94, 72); c.stroke(); c.restore();
  pon(d.compania, M + 112, 72, `800 42px ${PALO}`, '#fff', 'left', 500);
  pon('BILLETE + RESERVA', M + 112, 112, `600 25px ${PALO}`, '#ffd9b8');
  pon(d.clase, D, 92, `800 32px ${PALO}`, '#fff', 'right', 190);
  // Lo que imprime la máquina
  const dato = (t: string, v: string, x: number, y: number, ancho: number, tam = 42) => { pon(t.toUpperCase(), x, y, `700 21px ${PALO}`, MARCA, 'left', ancho); pon(v, x, y + tam + 1, `700 ${tam}px ${MONO}`, TINTA, 'left', ancho); };
  pon('SALIDA', M, 218, `700 21px ${PALO}`, MARCA); pon('LLEGADA', D, 218, `700 21px ${PALO}`, MARCA, 'right');
  pon(d.origen.toUpperCase(), M, 278, `700 58px ${MONO}`, TINTA, 'left', 280);
  pon(d.destino.toUpperCase(), D, 278, `700 58px ${MONO}`, TINTA, 'right', 430);
  c.strokeStyle = c.fillStyle = '#e8772e'; c.lineWidth = 5; c.beginPath(); c.moveTo(M + 14, 318); c.lineTo(D - 14, 318); c.stroke();
  for (const x of [M + 12, D - 12]) { c.beginPath(); c.arc(x, 318, 11, 0, 7); c.fill(); }
  pon('FECHA DEL VIAJE', M, 382, `700 21px ${PALO}`, MARCA);
  c.save(); c.font = '900 214px "Archivo Variable",Arial Black,sans-serif'; c.fillStyle = TINTA; c.textAlign = 'left'; c.translate(M - 8, 548); c.scale(0.9, 1); c.fillText(d.dia, 0, 0); c.restore();
  pon(d.mes, 336, 470, `900 100px "Archivo Variable",Arial Black,sans-serif`, TINTA, 'left', 230);
  pon(d.semana, 340, 540, `700 38px ${MONO}`, TINTA, 'left', 232);
  aztec(c, 604, 372, 236, 5);
  pon('PASAJERA', M, 640, `700 21px ${PALO}`, MARCA);
  pon(d.pasajera.toUpperCase(), M, 698, `700 60px ${MONO}`);
  c.strokeStyle = '#20202c55'; c.lineWidth = 2; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(M, 742); c.lineTo(D, 742); c.stroke(); c.setLineDash([]);
  d.campos.forEach(([t, v], i) => dato(t, v, M + (i % 3) * 272, 792 + Math.floor(i / 3) * 112, 252));
  // Precinto metalizado
  const o = c.createLinearGradient(M, 1030, M + 300, 1180); ['#cfd6ff', '#ffd0ea', '#d4fff0', '#fff3c4', '#cfd6ff'].forEach((x, i) => o.addColorStop(i / 4, x));
  c.fillStyle = o; c.beginPath(); c.roundRect(M, 1034, 150, 150, 14); c.fill();
  c.strokeStyle = '#8a86b8'; c.lineWidth = 2; for (let k = 8; k < 74; k += 9) { c.beginPath(); c.arc(M + 75, 1109, k, 0, 7); c.stroke(); }
  pon(`LOC. ${d.localizador}`, M + 178, 1078, `700 32px ${MONO}`, TINTA, 'left', 250);
  pon('Conserve este billete', M + 178, 1122, `600 23px ${PALO}`); pon('toda la vida', M + 178, 1152, `600 23px ${PALO}`);
  // Tampón del revisor, torcido y con la tinta desigual
  c.save(); c.translate(664, 1076); c.rotate(-0.16); c.globalAlpha = 0.8; c.strokeStyle = c.fillStyle = '#c4202f'; c.lineWidth = 8;
  c.beginPath(); c.roundRect(-190, -58, 380, 116, 14); c.stroke(); c.lineWidth = 3; c.beginPath(); c.roundRect(-176, -44, 352, 88, 8); c.stroke();
  c.font = '900 64px "Archivo Variable",Arial Black,sans-serif'; c.textAlign = 'center'; c.fillText(d.tampon.toUpperCase(), 0, 23, 330);
  c.restore();
  // Talón
  const y = PY * (1 - TALON);
  c.fillStyle = '#5a184612'; c.fillRect(0, y, PX, PY - y);
  pon('TALÓN DE CONTROL', M, y + 62, `700 21px ${PALO}`, MARCA);
  pon(`${d.dia} ${d.mes}`, M, y + 116, `700 50px ${MONO}`); pon(d.pasajera.toUpperCase(), D, y + 116, `700 50px ${MONO}`, TINTA, 'right', 400);
  barras(c, M, y + 146, D - M, 92);
  pon(`${d.localizador} 000724 2026`, PX / 2, y + 276, `700 27px ${MONO}`, TINTA, 'center');
}

function reverso(c: CanvasRenderingContext2D, d: DatosBillete): void {
  papel(c, '#efe6d0');
  c.fillStyle = '#2a1d18'; c.fillRect(0, 150, PX, 190); // banda magnética
  c.fillStyle = '#ffffff12'; for (let x = 0; x < PX; x += 5) c.fillRect(x, 150, 1, 190);
  c.fillStyle = TINTA; c.textAlign = 'left';
  c.font = `800 48px ${PALO}`; c.fillText('Condiciones del viaje', 60, 446);
  c.font = `600 41px ${PALO}`;
  let y = 530;
  d.condiciones.forEach((t, i) => {
    let linea = `${i + 1}.`;
    for (const p of t.split(' ')) { if (c.measureText(`${linea} ${p}`).width > PX - 130) { c.fillText(linea, 60, y); y += 54; linea = '    ' + p; } else linea += ` ${p}`; }
    c.fillText(linea, 60, y); y += 84;
  });
  c.font = `700 27px ${MONO}`; c.textAlign = 'center'; c.fillText(d.localizador, PX / 2, PY - 120);
  c.font = `800 44px ${PALO}`; c.fillStyle = MARCA; c.fillText(d.compania, PX / 2, PY - 190);
}

/** Un billete de tren de cartulina: se comba, brilla poco y por detrás lleva la banda magnética. */
export function billete(d: DatosBillete): Pieza & { lateral: Giro } {
  const grupo = new Group(), giro = new Giro(Math.PI);
  const cara = (pinta: (c: CanvasRenderingContext2D) => void, espejo: boolean) => dibujo(PX, PY, (c) => { pinta(c); recorta(c, espejo); });
  // El precinto es lo único metálico; la banda magnética, lo único liso.
  const brillo = dibujo(PX / 2, PY / 2, (c) => { c.scale(0.5, 0.5); c.fillStyle = 'rgb(0,205,0)'; c.fillRect(0, 0, PX, PY); c.fillStyle = 'rgb(0,50,235)'; c.beginPath(); c.roundRect(52, 1034, 150, 150, 14); c.fill(); }, true);
  const liso = dibujo(64, 128, (c) => { c.fillStyle = 'rgb(0,205,0)'; c.fillRect(0, 0, 64, 128); c.fillStyle = 'rgb(0,90,0)'; c.fillRect(0, (150 / PY) * 128, 64, (190 / PY) * 128); }, true);
  const comun = { alphaTest: 0.5, metalness: 1, roughness: 1, envMapIntensity: 0.62 };
  const ida = cara((c) => anverso(c, d), false), vuelta = cara((c) => reverso(c, d), true);
  const geo = new PlaneGeometry(W, H, 26, 40), detras = geo.clone();
  const uv = detras.attributes['uv'] as BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const canto = new Mesh(geo.clone(), new MeshPhysicalMaterial({ map: ida, color: '#cbbf9f', alphaTest: 0.5, roughness: 0.9, side: DoubleSide }));
  grupo.add(
    new Mesh(geo, new MeshPhysicalMaterial({ map: ida, metalnessMap: brillo, roughnessMap: brillo, ...comun, side: FrontSide })),
    new Mesh(detras, new MeshPhysicalMaterial({ map: vuelta, metalnessMap: liso, roughnessMap: liso, ...comun, side: BackSide })),
    canto,
  );
  const mallas = [[geo, 0.005], [detras, -0.005], [canto.geometry, 0]] as const;
  const quieto = Float32Array.from(geo.attributes['position'].array);
  const comba = (t: number, v: number) => {
    for (const [g, sale] of mallas) {
      const a = g.attributes['position'] as BufferAttribute;
      for (let i = 0; i < a.count; i++) {
        const x = quieto[i * 3], y = quieto[i * 3 + 1];
        const z = 0.13 * (x * x) - 0.1 * (y * y) * 0.55 + 0.028 * Math.sin(y * 2.4 + t * 1.1) - v * x * Math.abs(x) * 0.05 + 0.11 * Math.max(0, x + y - 1.35) ** 2 * 3;
        a.setZ(i, z + sale);
      }
      a.needsUpdate = true;
      g.computeVertexNormals();
    }
  };
  return {
    grupo, ancho: 1.5, alto: 2.52, lateral: giro,
    anima(t, dt) {
      giro.anima(dt);
      const e = t ? Math.exp(-t * 2.6) : 0;
      comba(t, Math.max(-3, Math.min(3, giro.velocidad)));
      grupo.position.set(0, Math.sin(t * 1.2) * 0.025 - e * 1.6, 0);
      grupo.rotation.set(-0.1 + Math.sin(t * 0.8) * 0.06 - e, 0.2 + Math.sin(t * 0.6) * 0.17 + giro.angulo + e * 2.4, -0.035 + Math.sin(t * 0.5) * 0.02 + e * 0.35);
    },
  };
}
