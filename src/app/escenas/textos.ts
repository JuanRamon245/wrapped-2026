import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Cofre } from '../cofre';
import {
  EscenaContador, EscenaEstado, EscenaFrase, EscenaIntro, EscenaLista, EscenaMundo, EscenaNumero, EscenaRodillo,
  PASO, Tono, fases, fotogramas, pocoMovimiento,
} from '../modelo';
import { Tres } from './tres';
import { Confeti } from './confeti';
import { Globo } from './globo';
import { Marca } from './marca';

const miles = new Intl.NumberFormat('es-ES', { useGrouping: true });
const suave = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

@Component({
  selector: 'e-intro', imports: [Marca], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro">
    @if (fase() < 1) { <app-marca class="gira" /> } @else { <h2 class="t2 in ya">{{ e().titulo }}</h2> }
  </div>`,
  styles: `.gira{width:148px;animation:sale 2.7s both cubic-bezier(.3,.1,.3,1)}
    @keyframes sale{0%{opacity:0;transform:scale(.6) rotate(-70deg);filter:blur(14px)}30%,78%{opacity:1;transform:none;filter:none}100%{opacity:0;transform:scale(1.25);filter:blur(16px)}}`,
})
export class EIntro { readonly e = input.required<EscenaIntro>(); readonly fase = fases(2700); }

@Component({
  selector: 'e-mundo', imports: [Globo], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><app-globo class="bola" [class.tenue]="fase() > 0" [lado]="250" />
    @if (fase() > 0) { <div class="texto">
      <p class="t1 in ya num">{{ cifra() }}</p>
      @for (l of e().lineas; track l) { <p class="s in ya" [style.--d]="0.5 + $index * 1.1">{{ l }}</p> }
    </div> }</div>`,
  styles: `.centro{position:absolute}.bola{position:absolute;transition:opacity 1s;opacity:1}.tenue{opacity:.3}.texto{position:relative}.s{margin-top:10px}`,
})
export class EMundo {
  readonly e = input.required<EscenaMundo>();
  readonly fase = fases(1900);
  private readonly suma = signal(0);
  readonly cifra = computed(() => miles.format(this.e().numero + this.suma()));
  constructor() { fotogramas((s) => { this.suma.set(Math.floor(Math.max(0, s - 2) * 4.3)); }); }
}

@Component({
  selector: 'e-frase', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><div class="caja"><h2 class="t2 in">{{ e().titulo }}</h2><p class="s in" style="--d:1.1">{{ e().sub }}</p></div></div>`,
  styles: `.caja{max-width:270px}`,
})
export class EFrase { readonly e = input.required<EscenaFrase>(); }

const GRITOS: [number, string, Tono][] = [
  [500, '¡Genial!', 'cian'], [2000, '¡Bravo!', 'lavanda'], [12000, '¡Te lo has currado!', 'lima'], [90000, '¡Estupendo!', 'rosa'], [Infinity, '¡Qué pasada!', 'ambar'],
];
@Component({
  selector: 'e-contador', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro" [attr.data-tono]="grito()[2]"><p class="s">{{ grito()[1] }}</p>
    <p class="cifra num" [class.brilla]="valor() === e().final">{{ texto() }}</p><p class="t3">{{ e().unidad }}</p></div>`,
  styles: `.cifra{font:900 16.2vw/1 var(--ancha);font-stretch:125%;letter-spacing:-.045em;margin:26px 0 24px;transition:text-shadow .6s}
    .brilla{text-shadow:0 0 22px color-mix(in srgb,var(--c) 60%,transparent)}.centro{color:var(--c)}`,
})
export class EContador {
  readonly e = input.required<EscenaContador>();
  readonly valor = signal(1);
  readonly texto = computed(() => miles.format(this.valor()));
  readonly grito = computed(() => GRITOS.find(([tope]) => this.valor() < tope)!);
  constructor() {
    fotogramas((s) => {
      const f = this.e().final, x = pocoMovimiento() ? 1 : Math.min(1, Math.max(0, s - 0.5) / 6);
      this.valor.set(x >= 1 ? f : Math.round(f ** (0.35 + 0.65 * suave(x))));
      return x < 1;
    });
  }
}

/** Fecha que cae rodando desde los días anteriores, como el reloj del original. */
@Component({
  selector: 'app-rueda', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="fijo">{{ fecha() }}</span><span class="cinta" aria-hidden="true" [style.--n]="dias().length - 1">@for (d of dias(); track d) { <span>{{ d }}</span> }</span>`,
  styles: `:host{display:block;position:relative;height:1.2em;overflow:hidden;line-height:1.2em}.fijo{visibility:hidden}
    .cinta{position:absolute;inset:0 0 auto;display:grid;animation:rueda 1.5s .2s both cubic-bezier(.2,.7,.1,1)}
    @keyframes rueda{to{transform:translateY(calc(var(--n)*-1.2em))}}`,
})
export class Rueda {
  readonly fecha = input.required<string>();
  readonly dias = computed(() => {
    const [dia, ...resto] = this.fecha().split(' ');
    const n = Math.min(4, +dia - 1);
    return Array.from({ length: n + 1 }, (_, i) => [+dia - n + i, ...resto].join(' '));
  });
}

@Component({
  selector: 'e-rodillo', imports: [Rueda], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><p class="s in cab">{{ e().titulo }}</p>
    @for (p of e().pasos; track $index) { @if (fase() > $index) {
      @if (p.entre) { <p class="entre in ya"><span>{{ p.entre }}</span></p> }
      @else { <div class="in ya"><app-rueda class="t1" [fecha]="p.fecha!" /><p class="s texto">{{ p.texto }}</p></div> }
    } @else { <div class="hueco" [class.corto]="p.entre"></div> } }</div>`,
  styles: `.cab{margin-bottom:30px}.texto{max-width:270px;margin:10px auto 0}.hueco{height:92px}.corto{height:86px}
    .entre{height:86px;display:grid;place-items:center;font-size:14px;font-weight:600;color:#fff}.entre span{padding:7px 14px;border-radius:99px;background:#0007}`,
})
export class ERodillo { readonly e = input.required<EscenaRodillo>(); readonly fase = fases(1300, 4400, 5700); }

@Component({
  selector: 'e-lista', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro lista" [class.fechas]="e().items[0].n.length > 2">
    @if (e().foto) { <figure class="in"><img [src]="cofre.url(e().foto)" [alt]="cofre.alt(e().foto)" />@if (e().pie) { <figcaption>{{ e().pie }}</figcaption> }</figure> }
    <h2 class="t3 in">{{ e().titulo }}</h2>@if (e().sub) { <p class="s in" style="--d:.2">{{ e().sub }}</p> }
    <ol>@for (f of e().items; track f.t) {
      <li class="in" [style.--d]="0.6 + $index * 1.15" [class.activa]="fase() === $index + 1"><span class="n">{{ f.n }}</span>
        <span class="c"><b>@for (t of trozos(f.t); track $index) { @if (t === 'xxx') { <i class="censura" aria-label="censurado"></i> } @else { {{ t }} } }</b>@if (f.s) { <small>{{ f.s }}</small> }</span>
        @if (fase() === $index + 1) { <span class="barras" aria-hidden="true"><i></i><i></i><i></i></span> }</li> }</ol></div>`,
  styles: `figure{margin:0 0 18px}figure img{width:150px;height:150px;object-fit:cover;object-position:50% 60%}figcaption{font-size:13px;font-weight:600;margin-top:8px}
    ol{list-style:none;padding:0;margin:20px 0 0;width:100%;text-align:left}
    li{display:flex;align-items:center;gap:14px;padding:13px 2px;border-top:1px solid;transition:color .5s}li:last-child{border-bottom:1px solid}
    .activa{color:#fff}.n{flex:none;width:18px;text-align:center;font-weight:600;font-size:17px}.fechas .n{width:52px;font-size:15px;text-align:left}
    .c{flex:1;min-width:0}b{display:block;font-size:21px;font-weight:600;line-height:1.18}.fechas b{font-size:18px}small{display:block;font-size:14px;font-weight:600;margin-top:3px;opacity:.86}
    .censura{display:inline-block;width:3.2em;height:.86em;background:currentColor;vertical-align:-.08em;border-radius:2px}`,
})
export class ELista {
  readonly e = input.required<EscenaLista>();
  readonly cofre = inject(Cofre);
  readonly fase = fases(...[0, 1, 2, 3, 4, 5].map((i) => PASO + 700 + i * 1150));
  trozos(t: string): string[] { return t.split(/(xxx)/); }
}

@Component({
  selector: 'e-numero', imports: [Confeti], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (e().confeti) { <app-confeti /> }<div class="centro"><p class="t3 in antes">{{ e().antes }}</p>
    <p class="cifra" [class.dos]="e().numero.length > 1">@for (c of e().numero.split(''); track $index) { <span class="in" [style.--d]="0.6 + $index * 0.25">{{ c }}</span> }</p>
    <p class="t1 in" style="--d:1.1">{{ e().unidad }}</p><p class="s in texto" style="--d:1.8">{{ e().texto }}</p></div>`,
  styles: `.antes{max-width:250px}.cifra{font:900 47vw/.8 var(--ancha);font-stretch:125%;letter-spacing:-.06em;margin:30px 0 28px;animation:brillo 4s 1.6s infinite both}
    .cifra span{display:inline-block}.dos{font-size:42vw}.texto{max-width:270px;margin-top:20px}
    @keyframes brillo{0%,100%{text-shadow:0 0 0 transparent}50%{text-shadow:0 0 34px color-mix(in srgb,var(--c) 55%,transparent)}}`,
})
export class ENumero { readonly e = input.required<EscenaNumero>(); }

@Component({
  selector: 'e-estado', imports: [Tres], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tres [crea]="crea" /><div class="arriba"><p class="s in" style="--d:.6">{{ e().antes }}</p><h2 class="t0 in" style="--d:.9">{{ e().titulo }}</h2></div>
    <p class="abajo s in" style="--d:1.9">{{ e().texto }}</p>`,
  styles: `app-tres{position:absolute;inset:21% 0 30%}.arriba{position:absolute;top:max(70px,12%);inset-inline:20px;text-align:center}.t0{margin-top:8px}.abajo{position:absolute;top:71%;left:50%;width:280px;margin-left:-140px;text-align:center}`,
})
export class EEstado {
  readonly e = input.required<EscenaEstado>();
  readonly crea = (m: typeof import('../tres')) => m.tele();
}
