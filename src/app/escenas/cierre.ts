import { ChangeDetectionStrategy, Component, inject, input, output, signal, computed, DestroyRef } from '@angular/core';
import { Cofre } from '../cofre';
import { Lateral, LateralDirective } from '../gestos';
import { EscenaFinal, EscenaLogo, EscenaResumen, Tarjeta, fases } from '../modelo';
import { PALETAS } from '../paletas';
import { Marca } from './marca';

@Component({
  selector: 'e-logo', imports: [Marca], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro">@if (fase() < 1) { <div class="logo"><app-marca /><b>2026</b></div> } @else { <h2 class="t2 in ya">{{ e().titulo }}</h2><p class="s in ya" style="--d:.8">{{ e().sub }}</p> }</div>`,
  styles: `.logo{display:flex;align-items:center;gap:8px;animation:nace 4s both}app-marca{width:27vw;max-width:120px}
    b{font:italic 900 31vw/.8 var(--ancha);font-stretch:66%;letter-spacing:-.06em;padding-right:.08em;background:linear-gradient(115deg,#ffc46e 14%,#6f9a14 46%,#86c6ee 62%,#5637d6 88%);background-clip:text;-webkit-background-clip:text;color:transparent}.s{margin-top:10px}
    @keyframes nace{0%{opacity:0;filter:blur(26px)}28%,80%{opacity:1;filter:none}100%{opacity:0;filter:blur(20px);transform:scale(1.1)}}`,
})
export class ELogo { readonly e = input.required<EscenaLogo>(); readonly fase = fases(4000); }

@Component({
  selector: 'e-resumen', imports: [Marca, LateralDirective], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="riel" [lateral]="lateral" [class.agarrada]="dx() !== 0" [style.--i]="i()" [style.--x]="dx()" role="region" aria-label="Resumen del año, desliza en horizontal">@for (t of e().tarjetas; track t.cab) { <article [attr.data-tono]="t.tono"><h2 class="s">{{ t.cab }}</h2>
      <div class="ficha"><div class="arte" [style.background]="arte(t)"><div [class]="'n' + t.fotos.length" [class.redonda]="t.redonda">@for (f of t.fotos; track f) { <img [src]="cofre.url(f)" [alt]="cofre.alt(f)" /> }</div></div>
        <div class="info">@for (l of t.listas ?? []; track l[0]) { <div><small>{{ l[0] }}</small><ol>@for (x of l[1]; track x) { <li>{{ x }}</li> }</ol></div> }
          @for (d of t.datos; track d[0]) { <div [class.ancho]="t.datos.length === 3 && $last"><small>{{ d[0] }}</small><b>{{ d[1] }}</b></div> }</div>
        <footer><app-marca /><span>WRAPPED 2026</span></footer></div></article> }</div>
    <div class="puntos" aria-hidden="true">@for (t of e().tarjetas; track t.cab) { <i [class.si]="$index === i()"></i> }</div>`,
  styles: `:host{position:absolute;inset:70px 0 96px;display:flex;flex-direction:column;justify-content:center}
    .riel{display:flex;gap:14px;padding:0 14vw 18px;cursor:grab;transition:transform .5s cubic-bezier(.2,.8,.2,1);transform:translate3d(calc(var(--i)*(-72vw - 14px) + var(--x)*1px),0,0)}.agarrada{transition:none}
    article{flex:0 0 72vw;color:var(--c);text-align:center}.ficha{margin-top:12px;background:#1b1b1b;box-shadow:0 0 26px color-mix(in srgb,var(--c) 34%,transparent);text-align:left}
    .arte{height:min(31dvh,62vw);display:grid;place-items:center;overflow:hidden}.arte>div{position:relative;width:min(24dvh,50vw);aspect-ratio:1}img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:50% 30%}
    .redonda img{border-radius:50%;object-position:50% 20%}.n3 img{width:52%;height:52%}.n3 img:nth-child(1){left:-9%;top:-3%}.n3 img:nth-child(2){right:-9%;top:6%}.n3 img:nth-child(3){left:20%;bottom:-3%}
    .info{padding:14px 15px 4px;display:grid;grid-template-columns:1fr 1fr;gap:12px 10px}.ancho{grid-column:1/-1}small{display:block;font-size:12px;font-weight:600;margin-bottom:3px}ol{list-style:none;counter-reset:x;margin:0;padding:0;font-size:13.500px;font-weight:600;line-height:1.36}
    li{counter-increment:x}li::before{content:counter(x) ' '}b{font-size:19px;font-weight:600;line-height:1.12;display:block}footer{display:flex;justify-content:space-between;align-items:center;padding:8px 15px 14px;font-size:12px;font-weight:700}footer app-marca{width:24px;--sello:var(--c);--hueco:#1b1b1b;--onda:var(--c)}
    .puntos{display:flex;justify-content:center;gap:9px}.puntos i{width:7px;height:7px;border-radius:50%;background:#fff5}.puntos .si{background:#fff}`,
})
export class EResumen {
  readonly e = input.required<EscenaResumen>();
  readonly cofre = inject(Cofre);
  readonly i = signal(0);
  readonly dx = signal(0);
  readonly lateral: Lateral = {
    sigue: (dx) => this.dx.set(this.hay(dx) ? dx : dx * 0.28), // en los extremos ofrece resistencia
    suelta: (hacia) => { this.dx.set(0); if (hacia && this.hay(hacia)) this.i.update((i) => i - hacia); },
  };
  private hay(hacia: number): boolean { return hacia < 0 ? this.i() < this.e().tarjetas.length - 1 : this.i() > 0; }
  arte(t: Tarjeta): string {
    const [, a, b, c, d, f] = PALETAS[t.paleta];
    return `radial-gradient(58% 40% at 8% 12%,${f} 8%,${d} 32%,${c} 52%,${b} 70%,${a} 86%,transparent),radial-gradient(60% 46% at 96% 78%,${f} 6%,${d} 28%,${c} 50%,${b} 70%,${a} 88%,transparent),#1b1b1b`;
  }
}

// Vuestra silueta, calcada a mano de la foto en la que cruzáis de espaldas.
const ELLA = '345,212 312,228 298,250 288,290 275,320 262,352 243,384 235,403 205,418 180,450 167,490 158,535 145,580 122,630 100,685 80,735 62,775 48,815 42,855 58,884 82,896 94,886 86,872 101,855 106,803 128,772 160,777 198,772 201,812 214,860 233,920 244,980 254,1040 264,1082 281,1112 301,1152 319,1200 311,1250 296,1310 281,1368 274,1398 308,1420 314,1464 330,1486 385,1486 391,1468 386,1432 389,1400 401,1348 416,1290 431,1220 446,1150 463,1070 476,1000 483,940 493,880 496,830 493,762 486,702 478,662 476,618 490,640 515,684 545,726 568,762 595,781 622,777 642,760 646,736 630,718 605,684 580,648 560,608 545,563 531,520 526,488 514,458 500,430 482,409 466,398 455,372 440,343 425,308 408,268 395,238 375,218';
const EL = '790,54 776,84 750,108 742,136 757,160 738,168 742,192 753,204 758,232 768,254 758,268 716,290 690,316 674,360 655,420 639,480 620,536 611,600 599,660 604,712 626,738 646,742 642,694 664,634 694,560 686,600 676,660 671,738 667,790 655,862 656,940 666,1000 662,1060 668,1130 681,1180 704,1204 713,1252 719,1272 706,1322 708,1362 736,1381 770,1377 786,1350 801,1310 820,1270 823,1228 841,1196 833,1160 841,1120 856,1070 869,1000 886,940 906,870 926,802 938,784 949,740 951,680 956,620 961,576 966,622 976,680 984,734 961,780 963,828 970,839 992,831 1016,810 1022,770 1015,730 1018,680 1016,610 1015,563 1053,541 1036,470 1011,400 991,345 970,310 940,289 905,272 884,260 906,240 926,200 931,164 922,130 925,99 905,74 880,64 850,66 820,64';

const curva = (texto: string): string => {
  const p = texto.split(' ').map((x) => x.split(',').map(Number)), n = p.length;
  let d = `M${p[0]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    const q = (k: 0 | 1) => [(b[k] + (c[k] - a[k]) / 6).toFixed(1), (c[k] - (e[k] - b[k]) / 6).toFixed(1)];
    const [x1, x2] = q(0), [y1, y2] = q(1);
    d += `C${x1},${y1} ${x2},${y2} ${c}`;
  }
  return d + 'Z';
};

@Component({
  selector: 'e-final', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="cielo"><div class="sol"></div></div><div class="suelo"></div>
    <svg class="pareja" viewBox="30 40 1040 1460" role="img" aria-label="Los dos de espaldas, cogidos de la mano, mirando el atardecer"><g><path [attr.d]="ella" /></g><g><path [attr.d]="el" /></g></svg>
    <button type="button" class="frase" (click)="pasa()" [attr.aria-label]="ultima() ? null : 'Pasar a la frase siguiente'"><span aria-live="polite">@for (f of [e().frases[i()]]; track f) { <span class="linea" [class.fin]="ultima()">{{ f }}</span> }</span></button>
    @if (acabada()) { <button type="button" class="otra" (click)="repite.emit()">Volver a verlo desde el principio</button> }`,
  styles: `:host{position:absolute;inset:0;overflow:hidden;background:#150f2b}.cielo{position:absolute;inset:0 0 21%;overflow:hidden;background:linear-gradient(#17112f,#3b1f54 34%,#8a3563 58%,#e0633f 80%,#ffb765)}
    .sol{position:absolute;left:50%;bottom:-9vw;width:46vw;aspect-ratio:1;margin-left:-23vw;border-radius:50%;background:linear-gradient(#ffe9b0,#ffc266 60%,#ff8f4d);box-shadow:0 0 70px 34px #ffb76566;animation:baja 45s both linear}
    .suelo{position:absolute;inset:79% 0 0;background:linear-gradient(#3a1a33,#150f2b 55%)}.suelo::before{content:'';position:absolute;left:50%;top:0;width:60vw;height:70%;margin-left:-30vw;background:radial-gradient(50% 100% at 50% 0,#ff9a5a66,transparent)}
    .pareja{position:absolute;left:50%;bottom:11%;height:31dvh;translate:-50% 0;fill:#120b20}.pareja g{transform-origin:50% 100%;transform-box:fill-box;animation:respira 5s infinite alternate ease-in-out}.pareja g+g{animation-duration:6s}
    .frase{position:absolute;inset:0 0 40%;padding:78px 30px 20px;border:0;background:none;color:#fff;display:grid;place-items:center;text-align:center;font:600 22px/1.38 var(--texto);text-wrap:balance}
    .linea{display:block;animation:aparece 1.6s both}.fin{font-size:25px}
    .otra{position:absolute;bottom:26px;left:50%;translate:-50% 0;white-space:nowrap;min-height:44px;padding:0 20px;border:0;border-radius:99px;background:#fff;color:#17112f;font:700 14px var(--texto);animation:aparece 1.4s both}
    @keyframes aparece{from{opacity:0;transform:translateY(10px);filter:blur(6px)}}@keyframes baja{from{transform:translateY(-16vw)}to{transform:translateY(3vw)}}@keyframes respira{to{transform:scaleY(1.006) rotate(.25deg)}}`,
})
export class EFinal {
  readonly e = input.required<EscenaFinal>();
  readonly repite = output<void>();
  readonly i = signal(0);
  readonly acabada = signal(false);
  readonly ultima = computed(() => this.i() === this.e().frases.length - 1);
  readonly ella = curva(ELLA);
  readonly el = curva(EL);
  private reloj = 0;

  constructor() {
    this.reloj = window.setTimeout(() => this.espera(), 900);
    inject(DestroyRef).onDestroy(() => clearTimeout(this.reloj));
  }
  private espera(): void {
    clearTimeout(this.reloj);
    // Tiempo de lectura tranquila: unos 75 ms por letra más un respiro.
    const ms = 1900 + this.e().frases[this.i()].length * 75;
    this.reloj = window.setTimeout(() => (this.ultima() ? this.acabada.set(true) : this.pasa()), ms);
  }
  pasa(): void {
    if (this.ultima()) return;
    this.i.update((i) => i + 1);
    this.espera();
  }
}
