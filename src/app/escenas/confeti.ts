import { ChangeDetectionStrategy, Component } from '@angular/core';

const COLORES = ['#ffc46e', '#f5938c', '#a79bf5', '#a9f5f0', '#cff56a', '#f08bd8'];

@Component({
  selector: 'app-confeti', changeDetection: ChangeDetectionStrategy.OnPush, host: { 'aria-hidden': 'true' },
  template: `@for (p of piezas; track $index) { <i [class.cor]="p.cor" [style.left.%]="p.x" [style.--giro]="p.giro + 'deg'" [style.--va]="p.va + 'vw'" [style.color]="p.color" [style.animation-duration.s]="p.dura" [style.animation-delay.s]="p.espera"></i> }`,
  styles: `:host{position:absolute;inset:0;overflow:hidden;pointer-events:none}
    i{position:absolute;top:-5%;width:11px;height:7px;background:currentColor;animation:cae linear infinite both}
    .cor{width:13px;height:12px;clip-path:path('M6.500 12C2 8.500 0 6 0 3.500 0 1.500 1.500 0 3.300 0 4.700 0 5.900.7 6.500 1.900 7.100.7 8.300 0 9.700 0 11.500 0 13 1.500 13 3.500 13 6 11 8.500 6.500 12z')}
    @keyframes cae{to{transform:translate(var(--va),112dvh) rotate3d(1,1,.4,var(--giro))}}
    @media (prefers-reduced-motion:reduce){:host{display:none}}`,
})
export class Confeti {
  readonly piezas = Array.from({ length: 34 }, (_, i) => ({
    x: Math.random() * 100, giro: 500 + Math.random() * 900, va: Math.random() * 24 - 12, color: COLORES[i % 6],
    dura: 4.5 + Math.random() * 4, espera: 0.8 + Math.random() * 5, cor: i % 3 === 0,
  }));
}
