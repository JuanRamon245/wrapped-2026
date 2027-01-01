import { Directive, Injectable, inject, input, DestroyRef, OnInit } from '@angular/core';

/** Lo que se mueve de lado dentro de una pantalla: un mazo, unas cartas, un billete… */
export interface Lateral {
  /** Se llama mientras el dedo se mueve, con la distancia recorrida en píxeles. */
  sigue(dx: number): void;
  /** Al soltar: -1 si ha empujado a la izquierda, 1 a la derecha y 0 si se ha arrepentido. */
  suelta(hacia: -1 | 0 | 1, velocidad: number): void;
}
interface Vertical { sigue(dy: number): void; suelta(hacia: -1 | 0 | 1): void }

const DECIDE = 9; // píxeles antes de saber si el gesto va de lado, hacia arriba o es un toque
const LEJOS = 56, RAPIDO = 0.35; // se acepta por distancia o por velocidad (píxeles por milisegundo)

/**
 * El único sitio de la web que escucha el dedo o el ratón. Decide una vez la dirección de cada gesto y ya no
 * la cambia, así que pasar una carta nunca cambia de pantalla, ni al revés, ni cuenta como un toque.
 */
@Injectable({ providedIn: 'root' })
export class Gestos {
  vertical: Vertical | null = null;
  lateral: Lateral | null = null;
  /** Si hay algo abierto encima, cualquier deslizamiento lo cierra. */
  tapa: (() => void) | null = null;

  private dedo: number | null = null;
  private eje: 'x' | 'y' | 'tapa' | 'nada' | null = null;
  private x = 0;
  private y = 0;
  private puntos: { t: number; x: number; y: number }[] = [];
  private arrastrado = false;

  escucha(zona: HTMLElement): void {
    zona.addEventListener('pointerdown', (ev) => this.baja(ev));
    zona.addEventListener('pointermove', (ev) => this.mueve(ev, zona));
    zona.addEventListener('pointerup', (ev) => this.sube(ev));
    zona.addEventListener('pointercancel', (ev) => this.anula(ev));
    zona.addEventListener('lostpointercapture', (ev) => this.anula(ev));
    zona.addEventListener('dragstart', (ev) => ev.preventDefault());
    // El navegador manda un toque al soltar aunque se haya deslizado: ese se tira antes de que llegue a nadie.
    zona.addEventListener('click', (ev) => {
      if (this.arrastrado && ev.detail) { ev.stopPropagation(); ev.preventDefault(); }
      this.arrastrado = false;
    }, true);
  }

  private baja(ev: PointerEvent): void {
    if (this.dedo !== null || ev.button > 0) return;
    this.dedo = ev.pointerId;
    this.eje = null;
    this.arrastrado = false;
    this.x = ev.clientX;
    this.y = ev.clientY;
    this.puntos = [{ t: ev.timeStamp, x: ev.clientX, y: ev.clientY }];
  }

  private mueve(ev: PointerEvent, zona: HTMLElement): void {
    if (ev.pointerId !== this.dedo) return;
    const dx = ev.clientX - this.x, dy = ev.clientY - this.y;
    this.puntos.push({ t: ev.timeStamp, x: ev.clientX, y: ev.clientY });
    while (this.puntos.length > 2 && ev.timeStamp - this.puntos[0].t > 110) this.puntos.shift();
    if (!this.eje) {
      if (Math.hypot(dx, dy) < DECIDE) return;
      this.arrastrado = true;
      this.eje = this.tapa ? 'tapa' : Math.abs(dy) >= Math.abs(dx) ? 'y' : this.lateral ? 'x' : 'nada';
      zona.setPointerCapture(ev.pointerId);
    }
    if (this.eje === 'x') this.lateral?.sigue(dx);
    else if (this.eje === 'y') this.vertical?.sigue(dy);
  }

  private sube(ev: PointerEvent): void {
    if (ev.pointerId !== this.dedo) return;
    const eje = this.eje, a = this.puntos[0], ms = Math.max(16, ev.timeStamp - a.t);
    this.acaba();
    if (eje === 'tapa') return this.tapa?.();
    const [total, v] = eje === 'x' ? [ev.clientX - this.x, (ev.clientX - a.x) / ms] : [ev.clientY - this.y, (ev.clientY - a.y) / ms];
    // Si al final el dedo vuelve atrás, es que se ha arrepentido.
    const vale = Math.abs(v) > RAPIDO ? Math.sign(v) === Math.sign(total) : Math.abs(total) > LEJOS;
    const hacia = (vale ? Math.sign(total) : 0) as -1 | 0 | 1;
    if (eje === 'x') this.lateral?.suelta(hacia, v);
    else if (eje === 'y') this.vertical?.suelta(hacia);
  }

  private anula(ev: PointerEvent): void {
    if (ev.pointerId !== this.dedo) return;
    const eje = this.eje;
    this.acaba();
    if (eje === 'x') this.lateral?.suelta(0, 0);
    else if (eje === 'y') this.vertical?.suelta(0);
  }

  private acaba(): void { this.dedo = null; this.eje = null; }
}

/** Marca la parte de la pantalla que se mueve de lado; el gesto vale empezando en cualquier punto. */
@Directive({ selector: '[lateral]' })
export class LateralDirective implements OnInit {
  readonly lateral = input.required<Lateral>();
  private readonly gestos = inject(Gestos);
  constructor() {
    inject(DestroyRef).onDestroy(() => { if (this.gestos.lateral === this.lateral()) this.gestos.lateral = null; });
  }
  ngOnInit(): void { this.gestos.lateral = this.lateral(); }
}
