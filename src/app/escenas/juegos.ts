import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Cofre } from '../cofre';
import { Lateral, LateralDirective } from '../gestos';
import { EscenaAlma, EscenaBillete, EscenaFuturo, EscenaSobre, PASO, fases } from '../modelo';
import type { PiezaSobre } from '../tres/sobre';
import { Confeti } from './confeti';
import { Globo } from './globo';
import { Marca } from './marca';
import { Tres } from './tres';

@Component({
  selector: 'e-billete', imports: [Tres], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><app-tres [crea]="crea" (lista)="pieza = $event" (click)="vuelta()" role="img" [attr.aria-label]="'Billete de tren solo de ida, ' + e().billete.dia + ' ' + e().billete.mes" />
    <p class="pista in" style="--d:2.6">Desliza para ver el reverso</p><h2 class="t2 in" style="--d:1.3">{{ e().titulo }}</h2><p class="s in" style="--d:2">{{ e().sub }}</p></div>`,
  styles: `.centro{inset:58px 0 92px}app-tres{width:100%;flex:1;min-height:0}.pista{color:#fff;font-size:13px;margin:4px 0 10px}.s{margin-top:6px}`,
})
export class EBillete {
  readonly e = input.required<EscenaBillete>();
  pieza: ReturnType<typeof import('../tres').billete> | null = null;
  readonly crea = (m: typeof import('../tres')) => m.billete(this.e().billete);
  vuelta(): void { this.pieza?.lateral.vuelta(); }
}

@Component({
  selector: 'e-sobre', imports: [Marca, Confeti, Tres, LateralDirective], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (estado() === 'texto') { <div class="centro"><div class="caja"><h2 class="t2 in">{{ e().titulo }}</h2><p class="s in" style="--d:1">{{ e().sub }}</p></div></div> }
    @if (estado() !== 'cartas') {
      <app-tres class="mesa3d" [crea]="crea" (lista)="llega($event)" />
      @if (estado() !== 'texto') { <button type="button" class="zona" (click)="abre()" [attr.aria-label]="'Abrir el sobre: ' + e().sobre"></button> }
      @if (estado() === 'sobre') { <p class="ayuda in ya" style="--d:.7">Deslízalo de lado para rasgarlo<br />¡Qué nervios!</p> } }
    @if (estado() === 'cartas') {
      @if (ultima() && girada()) { <app-confeti /> }
      <div class="centro alto"><h2 class="t2 num in ya">{{ ultima() ? (girada() ? e().final : 'N.º 1') : 'N.º ' + carta().n }}</h2>
        <div class="pila" [lateral]="lateral" (click)="gira()"><div class="mesa">
          @for (c of e().cartas; track c.n) { <div class="carta" [class.ida]="$index < i()" [class.agarrada]="$index === i() && dx() !== 0" [style.--p]="$index - i()" [style.--x]="$index === i() ? dx() : 0" [style.--l]="lados[$index]" [style.--g]="$index === i() && girada() !== (c.n === 1) ? 1 : 0" [attr.aria-hidden]="$index !== i()">
            <i class="canto"></i><i class="canto dos"></i>
            <div class="cara"><span class="lomo"><app-marca /><b>WRAPPED2026</b><small>{{ c.n === 1 ? 'Cazadora' : 'Cazador' }} top n.º {{ c.n }}</small></span>
              <span class="foto"><img [src]="cofre.url(c.foto)" [alt]="cofre.alt(c.foto)" /></span><strong>{{ c.nombre }}</strong>
              <span class="datos"><span><small>{{ c.a[0] }}</small>{{ c.a[1] }}</span><span><small>{{ c.b[0] }}</small>{{ c.b[1] }}</span></span></div>
            <div class="cara dorso" [class.negra]="c.n === 1"><app-marca />@if (c.n === 1) { <p>?</p> } @else { <p>{{ c.dorso }}</p> }</div></div> }
        </div></div>
        @if (ultima() && girada()) { <p class="s in ya fin" style="--d:.8">{{ carta().dorso }}</p> }
        @else { <p class="ayuda fija">Toca para darle la vuelta@if (!ultima()) {<br />Desliza para pasar a la siguiente}</p> }
        <span class="paso">@if (!ultima()) { <button type="button" (click)="pasa(1)">Siguiente carta</button> }</span></div> }`,
  styles: `.caja{max-width:280px}.centro:has(.caja){padding-bottom:16dvh}.ayuda{position:absolute;top:calc(50% + min(26.6dvh,46vw) + 14px);inset-inline:0;text-align:center;color:#fff;font-size:15px;font-weight:600;line-height:1.35;pointer-events:none}.fija{position:static;margin-top:18px}
    .mesa3d{position:absolute;inset:0}.zona{position:absolute;inset:18% 12% 22%;border:0;background:none;border-radius:20px;cursor:grab}
    .alto{justify-content:flex-start;padding-top:4.5dvh}.pila{width:min(74vw,310px,38dvh);aspect-ratio:.72;margin-top:18px;perspective:1100px;cursor:grab;animation:brota .5s both}@keyframes brota{from{transform:scale(.95);opacity:0}}
    .mesa{position:relative;width:100%;height:100%;transform-style:preserve-3d;animation:mece 7s infinite alternate ease-in-out}@keyframes mece{from{transform:rotateX(4deg) rotateY(-9deg)}to{transform:rotateX(-3deg) rotateY(9deg)}}
    .carta{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .35s .15s;
      transform:translate3d(calc(var(--p)*4px + var(--x)*1px),calc(var(--p)*5px),calc(var(--p)*-9px)) rotate(calc(var(--x)*.05deg)) rotateY(calc(var(--g)*180deg + var(--x)*.1deg))}
    .agarrada{transition:none}.ida{transform:translate3d(calc(var(--l)*135vw),20px,40px) rotate(calc(var(--l)*20deg)) rotateY(calc(var(--l)*40deg));opacity:0;pointer-events:none}
    .canto{position:absolute;inset:0;border-radius:38% 5% 5% 5%/27% 4% 4% 4%;background:#d9d3ff;transform:translateZ(-1px)}.dos{background:#a99ce8;transform:translateZ(1px)}
    .cara{position:absolute;inset:0;overflow:hidden;transform:translateZ(2.5px);backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:38% 5% 5% 5%/27% 4% 4% 4%;padding:6% 7%;background:radial-gradient(130% 90% at 70% 4%,#bdf3ff 6%,#8f86f0 34%,#5637d6 62%,#7fb9c9 92%,#b9d98a);color:#e6fbff;display:flex;flex-direction:column;text-align:left}
    .cara::before{content:'';position:absolute;inset:0;background:linear-gradient(110deg,#ffc46ecc,transparent 32%)}.cara>*{position:relative}
    .foto{width:76%;aspect-ratio:1;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2px #0d2436}.foto img{width:100%;height:100%;object-fit:cover;object-position:50% 40%}
    strong{font-size:11vw;font-weight:600;line-height:1.05;margin:auto 0 8px;letter-spacing:-.02em}.datos{display:flex;gap:16px;border-top:1px solid #e6fbff99;padding-top:8px;font-size:19px;font-weight:600;width:84%}.datos small{display:block;font-size:12px;line-height:1.15;margin-bottom:2px}
    .lomo{position:absolute!important;right:0;top:0;bottom:0;width:15%;background:#ffffff2e;color:#0f1030;display:flex;flex-direction:column;align-items:center;padding-top:9%;gap:9px}.lomo app-marca{width:56%;--sello:#0f1030;--hueco:#cfeeff;--onda:#0f1030}
    .lomo b{writing-mode:vertical-rl;font:italic 900 5.6vw/1 var(--ancha);font-stretch:62%;letter-spacing:-.03em}.lomo small{writing-mode:vertical-rl;font-size:12px;font-weight:600;margin-top:auto;padding-bottom:14px}
    .cara::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 38%,#ffffff40 49%,transparent 60%);background-size:260% 100%;animation:destello 7s infinite alternate ease-in-out}@keyframes destello{from{background-position:110% 0}to{background-position:-10% 0}}
    .dorso{transform:rotateY(180deg) translateZ(2.5px);border-radius:5% 38% 5% 5%/4% 27% 4% 4%;align-items:center;justify-content:center;text-align:center;gap:20px;padding:12%}.dorso app-marca{width:52px}.dorso p{font-size:19px;font-weight:600;line-height:1.3;color:#fff;text-shadow:0 1px 8px #2a1470}
    .negra{background:radial-gradient(90% 50% at 50% 100%,#5637d666,transparent),#0b0b0f}.negra::before{display:none}.negra p{font:900 90px/1 var(--ancha);color:#a79bf5}
    .fin{max-width:290px;margin-top:22px}.paso{height:0}.paso button{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.paso button:focus-visible{position:static;width:auto;height:auto;clip-path:none}`,
})
export class ESobre {
  readonly e = input.required<EscenaSobre>();
  readonly cofre = inject(Cofre);
  private readonly fase = fases(3600);
  private readonly toque = signal<'nada' | 'abre' | 'cartas'>('nada');
  readonly estado = computed(() => (this.toque() !== 'nada' ? this.toque() : this.fase() > 0 ? 'sobre' : 'texto'));
  readonly i = signal(0);
  readonly girada = signal(false);
  readonly dx = signal(0);
  readonly lados: number[] = [];
  readonly carta = computed(() => this.e().cartas[this.i()]);
  readonly ultima = computed(() => this.i() === this.e().cartas.length - 1);
  private readonly pieza = signal<PiezaSobre | null>(null);

  readonly crea = (m: typeof import('../tres')) => {
    const e = this.e(), c = e.cartas[0];
    return m.sobre({
      titulo: e.sobre, sello: e.sello, detalle: `${e.cartas.length} cartas coleccionables`, numeros: `N.º 1-${e.cartas.length}`,
      carta: { nombre: c.nombre, foto: this.cofre.url(c.foto) }, rasgado: () => this.abre(),
    });
  };
  /** Las cartas se pasan empujándolas hacia cualquiera de los dos lados. */
  readonly lateral: Lateral = {
    sigue: (dx) => this.dx.set(this.ultima() ? dx * 0.25 : dx),
    suelta: (hacia) => { this.dx.set(0); if (hacia) this.pasa(hacia); },
  };

  constructor() { effect(() => { if (this.estado() === 'sobre') this.pieza()?.entra(); }); }

  llega(p: PiezaSobre): void { this.pieza.set(p); }
  abre(): void {
    if (this.estado() !== 'sobre') return;
    const p = this.pieza();
    if (!p) return this.toque.set('cartas'); // sin gráficos 3D se pasa directamente a las cartas
    this.toque.set('abre');
    p.abre(() => this.toque.set('cartas'));
  }
  gira(): void { if (!(this.ultima() && this.girada())) this.girada.update((v) => !v); }
  pasa(lado: number): void {
    if (this.ultima()) return this.girada.set(true);
    this.lados[this.i()] = lado;
    this.girada.set(false);
    this.i.update((i) => i + 1);
  }
}

@Component({
  selector: 'e-futuro', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><p class="t3 in">{{ e().antes }}</p><div class="par">@for (h of e().nombres; track h[0]) {
      <figure [style.--d]="$index"><img [src]="cofre.url(h[1])" [alt]="cofre.alt(h[1])" /><figcaption class="t0">{{ h[0] }}</figcaption></figure> }</div><p class="s in" style="--d:2.4">{{ e().texto }}</p></div>`,
  styles: `.par{display:flex;justify-content:center;margin:26px 0 24px}figure{margin:0;animation:viaja 1.6s calc(.6s + var(--d)*.6s) both cubic-bezier(.1,.8,.2,1)}figure+figure{margin:46px 0 0 -14px}
    img{width:46vw;max-width:200px;aspect-ratio:1;object-fit:cover;border-radius:50%;box-shadow:0 0 0 3px #5637d6,0 0 30px #5637d6}figcaption{margin-top:12px}.s{max-width:270px}
    @keyframes viaja{from{opacity:0;transform:scale(.04) rotate(-60deg);filter:blur(6px)}}`,
})
export class EFuturo { readonly e = input.required<EscenaFuturo>(); readonly cofre = inject(Cofre); }

@Component({
  selector: 'e-alma', imports: [Globo], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let a = e(); <div class="arriba">@if (fase() < 1) { <h2 class="t2 in">{{ a.titulo }}</h2><p class="s in" style="--d:1.2">{{ a.sub }}</p> }
      @else { <img class="cara in ya" [src]="cofre.url(a.foto)" [alt]="cofre.alt(a.foto)" /><p class="s in ya" style="--d:.2">{{ a.antes }}</p><h2 class="t1 in ya" style="--d:.4">{{ a.lugar }}</h2>
        <dl>@for (d of a.datos; track d[0]) { <div class="in ya" [style.--d]="1 + $index * 0.4"><dt>{{ d[0] }}</dt><dd>{{ d[1] }}</dd></div> }</dl> }</div>
    <div class="bola" [class.sube]="fase() < 1"><app-globo [lado]="lado" [destino]="destino()" /></div>`,
  styles: `.arriba{position:absolute;top:max(74px,10dvh);inset-inline:22px;text-align:center;z-index:1}.t2{max-width:300px;margin:4dvh auto 10px}.cara{width:104px;height:104px;border-radius:50%;object-fit:cover;object-position:50% 30%;margin-bottom:14px;box-shadow:0 0 0 4px #8d7cff,0 0 0 7px #ee4b4b,0 0 24px #447a22}
    .t1{margin:4px 0 18px}dl{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:14px 10px}dt{font-size:14px;font-weight:600;line-height:1.2}dd{margin:3px 0 0;font-size:16px;font-weight:600;color:#fff}
    .bola{position:absolute;left:50%;translate:-50% 0;border-radius:50%;box-shadow:0 0 40px 16px #447a2299;transition:bottom 2.4s 1s cubic-bezier(.5,0,.2,1)}.bola{bottom:calc(var(--l)*-.5px)}.sube{bottom:6dvh}`,
  host: { '[style.--l]': 'lado' },
})
export class EAlma {
  readonly e = input.required<EscenaAlma>();
  readonly cofre = inject(Cofre);
  readonly lado = Math.round(Math.min(innerWidth * 0.92, innerHeight * 0.46));
  readonly fase = fases(PASO + 4300);
  readonly destino = computed(() => ({ lon: this.e().lon, lat: this.e().lat, espera: 3.6 }));
}
