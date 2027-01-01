import { Injectable, inject, signal } from '@angular/core';
import { Cofre } from './cofre';
import { Animo } from './modelo';

interface Pieza { bpm: number; acordes: number[][]; arpegio: number[]; bombo: number[]; plato: number[]; bajo: number[]; colchon: number; timbre: OscillatorType; pulsa: number }

const LA_MENOR = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]];
const RE_MENOR = [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64]];
const DO_MAYOR = [[48, 55, 60, 64], [47, 55, 59, 62], [45, 52, 57, 60], [41, 48, 53, 57]];

// Cada compás son 16 pasos; los números de bombo, plato y bajo dicen en qué paso suenan.
const PIEZAS: Record<Animo, Pieza> = {
  calma: { bpm: 82, acordes: LA_MENOR, arpegio: [0, -1, -1, 2, -1, -1, 1, -1, 3, -1, -1, 2, -1, -1, -1, -1], bombo: [], plato: [], bajo: [0], colchon: 1, timbre: 'sine', pulsa: 0.5 },
  pulso: { bpm: 112, acordes: LA_MENOR, arpegio: [0, -1, 2, 3, -1, 2, 1, -1, 0, -1, 2, 3, -1, 1, 2, -1], bombo: [0, 4, 8, 12], plato: [2, 6, 10, 14], bajo: [0, 3, 6, 10, 14], colchon: 0.6, timbre: 'triangle', pulsa: 0.45 },
  epico: { bpm: 92, acordes: RE_MENOR, arpegio: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3], bombo: [0, 3, 6, 8, 11, 14], plato: [], bajo: [0, 8], colchon: 1.15, timbre: 'triangle', pulsa: 0.28 },
  travieso: { bpm: 104, acordes: DO_MAYOR, arpegio: [0, -1, 2, -1, 3, -1, 2, -1, 1, -1, 3, -1, 2, 2, -1, -1], bombo: [0, 8], plato: [4, 12], bajo: [0, 6, 8, 14], colchon: 0.25, timbre: 'square', pulsa: 0.16 },
  final: { bpm: 62, acordes: DO_MAYOR, arpegio: [0, -1, 1, -1, 2, -1, 3, -1, 2, -1, 1, -1, 2, -1, -1, -1], bombo: [], plato: [], bajo: [0], colchon: 0.8, timbre: 'sine', pulsa: 0.6 },
};
const hz = (nota: number) => 440 * 2 ** ((nota - 69) / 12);

/** Suena la canción de cada parte y, donde no hay, música original generada en el momento. */
@Injectable({ providedIn: 'root' })
export class Musica {
  readonly silencio = signal(false);
  private ctx: BaseAudioContext | null = null;
  private general!: GainNode;
  private sala!: ConvolverNode;
  private ruido!: AudioBuffer;
  private animo: Animo = 'calma';
  private paso = 0;
  private proximo = 0;
  private readonly cofre = inject(Cofre);
  private salida!: GainNode;
  private propia!: GainNode;
  private tema: string | undefined;
  private suena: { tema: string; nodo: AudioBufferSourceNode; vol: GainNode } | null = null;
  private readonly discos = new Map<string, Promise<AudioBuffer | null>>();

  /** Hay que llamarla dentro de un toque: los móviles no dejan sonar nada antes. */
  arranca(): void {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.monta(ctx);
    void ctx.resume();
    setInterval(() => {
      if (ctx.state !== 'running') return;
      // Si el navegador ha dormido la página, se retoma desde ahora en vez de soltar las notas atrasadas.
      if (this.proximo < ctx.currentTime) this.proximo = ctx.currentTime + 0.05;
      if (!this.suena) this.programa(ctx.currentTime + 0.35);
    }, 90);
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx.suspend() : ctx.resume()));
  }

  /** `luego` es la parte que viene después: su canción se va preparando para que entre a tiempo. */
  pon(animo: Animo, tema?: string, luego?: string): void {
    if (animo !== this.animo) { this.animo = animo; this.paso = Math.floor(this.paso / 16) * 16; }
    if (tema !== this.tema) {
      this.tema = tema;
      void this.disco(tema).then((d) => { if (this.tema === tema) this.cambia(tema!, d); });
    }
    if (luego !== tema) void this.disco(luego);
    for (const t of this.discos.keys()) if (t !== tema && t !== luego && t !== this.suena?.tema) this.discos.delete(t); // cada una ocupa unos 25 MB
  }

  private disco(tema?: string): Promise<AudioBuffer | null> {
    if (!tema || !this.ctx) return Promise.resolve(null);
    let d = this.discos.get(tema);
    if (!d) {
      d = this.cofre.cancion(tema).then((b) => b && this.ctx!.decodeAudioData(b)).catch((e) => { console.error(`No suena ${tema}`, e); return null; });
      this.discos.set(tema, d);
    }
    return d;
  }

  /** Funde lo que suena con la canción nueva; con null vuelve la música propia. */
  private cambia(tema: string, disco: AudioBuffer | null): void {
    const ctx = this.ctx!, t = ctx.currentTime, vieja = this.suena;
    if (vieja) { vieja.vol.gain.setTargetAtTime(0, t, 0.4); vieja.nodo.stop(t + 2.5); }
    this.propia.gain.setTargetAtTime(disco ? 0 : 1, t, 0.4);
    this.suena = null;
    if (!disco) return;
    const nodo = ctx.createBufferSource(), vol = ctx.createGain();
    nodo.buffer = disco;
    nodo.loop = true;
    vol.gain.setValueAtTime(0, t);
    vol.gain.linearRampToValueAtTime(1, t + 0.9);
    nodo.connect(vol).connect(this.salida);
    nodo.start(t);
    this.suena = { tema, nodo, vol };
  }

  alterna(): void {
    this.silencio.update((s) => !s);
    if (this.ctx) this.salida.gain.setTargetAtTime(this.silencio() ? 0 : 1, this.ctx.currentTime, 0.08);
  }

  /** Monta la mesa de mezclas sobre un contexto; separado para poder medirla sin altavoces. */
  monta(ctx: BaseAudioContext): void {
    this.ctx = ctx;
    this.proximo = ctx.currentTime + 0.1;
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -14;
    limite.ratio.value = 5;
    // Medido: sin esta subida suena unos 7 dB por debajo de lo que pide el altavoz de un móvil.
    const subida = ctx.createGain();
    subida.gain.value = 2.3;
    this.salida = ctx.createGain();
    this.salida.gain.value = this.silencio() ? 0 : 1;
    this.salida.connect(ctx.destination);
    this.propia = ctx.createGain();
    limite.connect(subida).connect(this.propia).connect(this.salida);
    this.general = ctx.createGain();
    this.general.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.general.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2);
    this.general.connect(limite);
    this.ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    this.ruido.getChannelData(0).forEach((_, i, a) => (a[i] = Math.random() * 2 - 1));
    const cola = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
    for (let c = 0; c < 2; c++) cola.getChannelData(c).forEach((_, i, a) => (a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3));
    this.sala = ctx.createConvolver();
    this.sala.buffer = cola;
    const retorno = ctx.createGain();
    retorno.gain.value = 0.35;
    this.sala.connect(retorno).connect(this.general);
  }

  programa(hasta: number): void {
    while (this.proximo < hasta) {
      const p = PIEZAS[this.animo];
      const t = this.proximo, en = this.paso % 16, semi = 15 / p.bpm;
      const acorde = p.acordes[Math.floor(this.paso / 16) % p.acordes.length];
      if (en === 0) for (const n of acorde) this.colchon(n, t, semi * 16, p.colchon * 0.035);
      if (p.arpegio[en] >= 0) this.nota(acorde[p.arpegio[en]] + 12, t, p.pulsa, p.timbre, p.timbre === 'square' ? 0.035 : 0.13);
      if (p.bajo.includes(en)) this.nota(acorde[0] - 12, t, p.bajo.length > 1 ? 0.28 : 1.6, 'triangle', 0.17, false);
      if (p.bombo.includes(en)) this.bombo(t, this.animo === 'epico' ? 0.42 : 0.34);
      if (p.plato.includes(en)) this.plato(t);
      this.proximo += semi;
      this.paso++;
    }
  }

  private nota(n: number, t: number, dura: number, tipo: OscillatorType, vol: number, conSala = true): void {
    const o = this.ctx!.createOscillator(), g = this.ctx!.createGain();
    o.type = tipo;
    o.frequency.value = hz(n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dura + 0.25);
    o.connect(g).connect(this.general);
    if (conSala) g.connect(this.sala);
    o.start(t);
    o.stop(t + dura + 0.3);
  }

  private colchon(n: number, t: number, dura: number, vol: number): void {
    const f = this.ctx!.createBiquadFilter(), g = this.ctx!.createGain();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(420, t);
    f.frequency.linearRampToValueAtTime(1100, t + dura / 2);
    f.frequency.linearRampToValueAtTime(420, t + dura);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.5);
    g.gain.setValueAtTime(vol, t + Math.max(0.5, dura - 0.3));
    g.gain.linearRampToValueAtTime(0, t + dura + 0.6);
    for (const desafina of [-6, 6]) {
      const o = this.ctx!.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n);
      o.detune.value = desafina;
      o.connect(f);
      o.start(t);
      o.stop(t + dura + 0.7);
    }
    f.connect(g).connect(this.general);
    g.connect(this.sala);
  }

  private bombo(t: number, vol: number): void {
    const o = this.ctx!.createOscillator(), g = this.ctx!.createGain();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(this.general);
    o.start(t);
    o.stop(t + 0.32);
  }

  private plato(t: number): void {
    const s = this.ctx!.createBufferSource(), f = this.ctx!.createBiquadFilter(), g = this.ctx!.createGain();
    s.buffer = this.ruido;
    f.type = 'highpass';
    f.frequency.value = 7500;
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    s.connect(f).connect(g).connect(this.general);
    s.start(t, Math.random() * 0.8, 0.08);
  }
}
