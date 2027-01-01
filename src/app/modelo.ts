import { DestroyRef, Signal, inject, signal } from '@angular/core';
import type { DatosBillete } from './tres/billete';

export type Fondo = 'anillos' | 'rayas' | 'ondas' | 'halo' | 'portal' | 'estelas' | 'remolino' | 'bordes' | 'nada';
export type Tono = 'lavanda' | 'lima' | 'salmon' | 'cian' | 'ambar' | 'rosa' | 'blanco';
export type Animo = 'calma' | 'pulso' | 'epico' | 'travieso' | 'final';

interface Base {
  fondo: Fondo;
  paleta: string;
  tono: Tono;
  /** Segundos que tarda en llenarse la barra antes de ofrecer «Siguiente». */
  dur: number;
  musica: Animo;
  /** Parte a la que pertenece; si hay una canción con ese nombre, suena en vez de la música propia. */
  tema?: string;
  etiqueta?: string;
  enlace?: { texto: string; url: string };
}

export interface Fila { n: string; t: string; s?: string }
export interface Paso { fecha?: string; texto?: string; entre?: string }
export interface Carta { n: number; nombre: string; foto: string; a: [string, string]; b: [string, string]; dorso: string }
export interface Tarjeta {
  cab: string; tono: Tono; paleta: string; fotos: string[]; redonda?: boolean;
  listas?: [string, string[]][]; datos: [string, string][];
}

export type EscenaIntro = Base & { tipo: 'intro'; titulo: string };
export type EscenaMundo = Base & { tipo: 'mundo'; numero: number; lineas: string[] };
export type EscenaFrase = Base & { tipo: 'frase'; titulo: string; sub: string };
export type EscenaContador = Base & { tipo: 'contador'; final: number; unidad: string };
export type EscenaSagas = Base & { tipo: 'sagas'; titulo: string; sub: string };
export type EscenaSaga = Base & { tipo: 'saga'; n: number; nombre: string; img: string; frase: string };
export type EscenaRodillo = Base & { tipo: 'rodillo'; titulo: string; pasos: Paso[] };
export type EscenaLista = Base & { tipo: 'lista'; titulo: string; sub?: string; foto?: string; pie?: string; items: Fila[] };
export type EscenaNumero = Base & { tipo: 'numero'; antes: string; numero: string; unidad: string; texto: string; confeti?: boolean };
export type EscenaPlaylist = Base & { tipo: 'playlist'; portada: string; fecha: string; titulo: string };
export type EscenaEstado = Base & { tipo: 'estado'; antes: string; titulo: string; texto: string };
export type EscenaHito = Base & { tipo: 'hito'; modo: 'lleno' | 'cuadro'; foto?: string; video?: string; mini?: string; antes: string; titulo: string; texto: string };
export type EscenaFotos = Base & { tipo: 'fotos'; titulo: string; sub: string; fotos: string[]; items: string[] };
export type EscenaBillete = Base & { tipo: 'billete'; titulo: string; sub: string; billete: DatosBillete };
export type EscenaMazo = Base & { tipo: 'mazo'; titulo: string; sub: string; discos: { t: string; s: string }[] };
export type EscenaSobre = Base & { tipo: 'sobre'; titulo: string; sub: string; sobre: string; sello: string; final: string; cartas: Carta[] };
export type EscenaFuturo = Base & { tipo: 'futuro'; antes: string; nombres: [string, string][]; texto: string };
export type EscenaAlma = Base & { tipo: 'alma'; titulo: string; sub: string; antes: string; lugar: string; lon: number; lat: number; foto: string; datos: [string, string][] };
export type EscenaLogo = Base & { tipo: 'logo'; titulo: string; sub: string };
export type EscenaResumen = Base & { tipo: 'resumen'; tarjetas: Tarjeta[] };
export type EscenaFinal = Base & { tipo: 'final'; frases: string[] };

export type Escena =
  | EscenaIntro | EscenaMundo | EscenaFrase | EscenaContador | EscenaSagas | EscenaSaga | EscenaRodillo | EscenaLista
  | EscenaNumero | EscenaPlaylist | EscenaEstado | EscenaHito | EscenaFotos | EscenaBillete | EscenaMazo | EscenaSobre
  | EscenaFuturo | EscenaAlma | EscenaLogo | EscenaResumen | EscenaFinal;

/** Lo que dura el paso de una pantalla a la siguiente, en milisegundos. */
export const PASO = 620;

/** Contador que avanza en los instantes dados (ms desde que entra la pantalla). */
export function fases(...tiempos: number[]): Signal<number> {
  const fase = signal(0);
  const ids = tiempos.map((t, i) => setTimeout(() => fase.set(i + 1), t));
  inject(DestroyRef).onDestroy(() => ids.forEach(clearTimeout));
  return fase.asReadonly();
}

/** Llama a `pinta` en cada fotograma con los segundos transcurridos, hasta que devuelva false. */
export function fotogramas(pinta: (s: number) => boolean | void): void {
  let id = 0;
  const inicio = performance.now();
  const paso = (t: number) => {
    if (pinta(Math.max(0, t - inicio) / 1000) !== false) id = requestAnimationFrame(paso);
  };
  id = requestAnimationFrame(paso);
  inject(DestroyRef).onDestroy(() => cancelAnimationFrame(id));
}

export const pocoMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
