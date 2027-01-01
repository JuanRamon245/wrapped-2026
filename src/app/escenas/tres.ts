import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, input, output } from '@angular/core';
import { Gestos } from '../gestos';
import { PASO } from '../modelo';
import type { Pieza } from '../tres/taller';

type Modelos = typeof import('../tres');
const LETRAS = ['900 40px "Archivo Variable"', '700 40px "Figtree Variable"'];

/** Hueco para una pieza 3D. Se monta cuando la pantalla ya ha encajado, para no estorbar al deslizamiento. */
@Component({
  selector: 'app-tres', changeDetection: ChangeDetectionStrategy.OnPush, template: '',
  styles: ':host{display:block;position:relative;cursor:grab}',
})
export class Tres<P extends Pieza> {
  readonly crea = input.required<(m: Modelos) => P>();
  readonly lista = output<P>();

  constructor() {
    const hueco = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, gestos = inject(Gestos), destruir = inject(DestroyRef);
    let vivo = true, quita: (() => void) | null = null, pieza: P | null = null;
    destruir.onDestroy(() => {
      vivo = false;
      quita?.();
      if (pieza && gestos.lateral === pieza.lateral) gestos.lateral = null;
    });
    afterNextRender(async () => {
      try {
        const [m] = await Promise.all([import('../tres'), new Promise((r) => setTimeout(r, PASO + 40)), ...LETRAS.map((l) => document.fonts.load(l))]);
        if (!vivo) return;
        pieza = this.crea()(m);
        quita = m.muestra(hueco, pieza);
        gestos.lateral = pieza.lateral;
        this.lista.emit(pieza);
      } catch (e) {
        console.error('No se ha podido dibujar en 3D', e);
      }
    });
  }
}
