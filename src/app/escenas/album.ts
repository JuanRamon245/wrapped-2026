import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Cofre } from '../cofre';
import { EscenaFotos, EscenaHito, EscenaMazo, EscenaPlaylist, EscenaSaga, EscenaSagas, fases } from '../modelo';
import { Gestos, Lateral, LateralDirective } from '../gestos';
import { Marca } from './marca';

@Component({
  selector: 'e-sagas', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="mural" [class.va]="fase() > 0" aria-hidden="true">@for (n of casillas; track $index) { <img [src]="cofre.url('saga' + n)" alt="" [style.--l]="lejos($index)" /> }</div>
    <div class="centro texto" [class.sube]="fase() > 0"><div class="caja"><h2 class="t2 in">{{ e().titulo }}</h2><p class="s in" style="--d:1">{{ e().sub }}</p></div></div>`,
  styles: `.mural{position:absolute;inset:0;display:grid;grid-template-columns:repeat(5,34px);gap:34px 30px;place-content:center;opacity:0;transition:opacity .8s}
    .mural img{width:34px;height:34px;object-fit:cover;opacity:.16}.va{opacity:1}
    .va img{animation:luz 2.4s calc(var(--l)*.22s + .3s) both}.va{animation:acerca 4.2s both cubic-bezier(.6,0,.2,1)}
    @keyframes luz{40%{opacity:1;transform:scale(1.55)}100%{opacity:calc(1 - var(--l)*.16);transform:scale(1.35)}}
    @keyframes acerca{from{transform:scale(.8)}to{transform:scale(1.55)}}
    .texto{transition:transform 1s cubic-bezier(.6,0,.2,1)}.sube{transform:translateY(-31%)}.caja{max-width:290px;padding:18px 14px;border-radius:24px;transition:background 1s,box-shadow 1s}
    .sube .caja{background:#1e1e1ee8;box-shadow:0 0 30px 26px #1e1e1ee8}`,
})
export class ESagas {
  readonly e = input.required<EscenaSagas>();
  readonly cofre = inject(Cofre);
  readonly fase = fases(3400);
  // La saga 1 cae justo en el centro del mural: es la siguiente pantalla.
  readonly casillas = Array.from({ length: 45 }, (_, i) => ((((i - 22) * 4) % 9) + 9) % 9 + 1);
  lejos(i: number): number { return Math.hypot((i % 5) - 2, Math.floor(i / 5) - 4); }
}

@Component({
  selector: 'e-saga', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><div class="disco"><img class="atras" [src]="cofre.url(e().img)" alt="" /><img class="atras dos" [src]="cofre.url(e().img)" alt="" />
      <img class="tapa" [src]="cofre.url(e().img)" [alt]="'Portada de la saga ' + e().nombre + ', de EPIC: The Musical'" /></div>
    <p class="s in" style="--d:.9">Tu saga n.º {{ e().n }}</p><h2 class="t0 in" style="--d:1.1">{{ e().nombre }}</h2><p class="s in frase" style="--d:1.7">{{ e().frase }}</p></div>`,
  styles: `.disco{position:relative;width:min(72vw,40dvh);aspect-ratio:1;margin-bottom:28px;animation:llega 1.5s .1s both cubic-bezier(.2,.8,.2,1)}
    img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.atras{transform:rotate(-2.4deg) translate(-5px,3px);filter:brightness(.45)}.dos{transform:rotate(2deg) translate(6px,5px);filter:brightness(.6)}
    .tapa{box-shadow:0 12px 40px #0008}.t0{margin:6px 0 14px}.frase{max-width:280px}
    @keyframes llega{from{transform:scale(1.9);filter:blur(16px);opacity:0}}`,
})
export class ESaga { readonly e = input.required<EscenaSaga>(); readonly cofre = inject(Cofre); }

@Component({
  selector: 'e-playlist', imports: [Marca], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><div class="portada"><app-marca /><b>{{ e().portada }}</b><i>{{ e().fecha }}</i></div><h2 class="t2 in" style="--d:1.4">{{ e().titulo }}</h2></div>`,
  styles: `.portada{position:relative;overflow:hidden;width:min(78vw,42dvh);aspect-ratio:1;margin-bottom:26px;padding:15px;text-align:left;display:flex;flex-direction:column;color:#f5938c;
      background:radial-gradient(60% 34% at 18% 78%,#b0f2ff 25%,#3f87f5 48%,#27e55c 66%,#ef4a35 84%,transparent),radial-gradient(62% 30% at 92% 96%,#b0f2ff 20%,#3f87f5 45%,#27e55c 65%,#ef4a35 85%,transparent),#4a1f26;animation:tachan 1s .5s both cubic-bezier(.2,1.5,.4,1)}
    app-marca{width:26px;--sello:#f5938c;--hueco:#4a1f26;--onda:#f5938c}b{font:900 11.6vw/.92 var(--ancha);font-stretch:118%;letter-spacing:-.05em;margin-top:14px}
    i{position:absolute;right:14px;bottom:4px;font:italic 900 24vw/1 var(--ancha);font-stretch:62%;letter-spacing:-.05em;color:#1e1e1e}h2{max-width:300px}
    @keyframes tachan{from{opacity:0;transform:scale(.7) rotate(-8deg)}}`,
})
export class EPlaylist { readonly e = input.required<EscenaPlaylist>(); }

@Component({
  selector: 'e-hito', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let p = e(); @let v = cofre.url(p.video);
    @if (p.modo === 'lleno') { <img class="todo" [src]="cofre.url(p.foto)" [alt]="cofre.alt(p.foto)" /><div class="velo"></div> }
    <div [class]="p.modo"><div class="marco" [hidden]="p.modo === 'lleno'">
        @if (p.video) { @if (v) { <video #video [src]="v" [muted]="true" loop autoplay playsinline [attr.aria-label]="cofre.alt(p.video)"></video> } }
        @else if (p.modo === 'cuadro') { <img [src]="cofre.url(p.foto)" [alt]="cofre.alt(p.foto)" /> }
        @if (p.mini) { <img class="mini in" style="--d:1.6" [src]="cofre.url(p.mini)" [alt]="cofre.alt(p.mini)" /> }</div>
      <p class="s in" style="--d:.7">{{ p.antes }}</p><h2 class="t1 in" style="--d:.9">{{ p.titulo }}</h2><p class="s in texto" style="--d:1.6">{{ p.texto }}</p></div>`,
  styles: `.todo{position:absolute;inset:0;width:100%;height:75%;object-fit:cover;object-position:50% 40%;transform-origin:50% 100%;animation:entra 9s both ease-out}
    .velo{position:absolute;inset:0;background:linear-gradient(#0009,transparent 16%,transparent 48%,#1e1e1eb8 65%,#1e1e1e 75%)}
    .lleno{position:absolute;inset:auto 22px 116px;text-align:center}.cuadro{position:absolute;inset:64px 22px 104px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .marco{position:relative;margin-bottom:26px;animation:crece 1.1s .15s both cubic-bezier(.2,.8,.2,1)}.marco[hidden]{display:none}
    .marco>img:not(.mini),video{display:block;max-width:min(78vw,340px);max-height:43dvh;object-fit:cover;background:#111}
    .mini{position:absolute;right:-16px;bottom:-22px;width:31%;aspect-ratio:.74;object-fit:cover;rotate:5deg;box-shadow:0 6px 24px #0009}
    .t1{margin:6px 0 12px}.texto{max-width:300px;margin-inline:auto}
    @keyframes entra{from{transform:scale(1.1)}}@keyframes crece{from{opacity:0;transform:scale(.72)}}`,
})
export class EHito {
  readonly e = input.required<EscenaHito>();
  readonly cofre = inject(Cofre);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  constructor() {
    // Algunos móviles ignoran autoplay si «muted» llega tarde: se vuelve a pedir a mano.
    effect(() => { const v = this.video()?.nativeElement; if (v) { v.muted = true; v.play().catch(() => (v.controls = true)); } });
  }
}

const SITIOS = [[3, 0, 38, -4], [58, 2, 36, 3], [0, 47, 32, 3], [31, 30, 41, -2], [68, 50, 31, -5]];
@Component({
  selector: 'e-fotos', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><h2 class="t3 in">{{ e().titulo }}</h2><p class="s in blanco" style="--d:.3">{{ e().sub }}</p>
      <div class="collage">@for (f of e().fotos; track f) {
        <button type="button" class="in" (click)="ver.set(f)" [style.--d]="0.5 + $index * 0.18" [style.left.%]="sitios[$index][0]" [style.top.%]="sitios[$index][1]" [style.width.%]="sitios[$index][2]" [style.rotate.deg]="sitios[$index][3]" [attr.aria-label]="'Ver entera: ' + cofre.alt(f)"><img [src]="cofre.url(f)" alt="" /></button> }</div>
      <ol>@for (t of e().items; track t) { <li class="in" [style.--d]="1.6 + $index * 0.7"><span>{{ $index + 1 }}</span>{{ t }}</li> }</ol></div>
    @if (ver(); as f) { <button type="button" class="entera" (click)="ver.set(null)" aria-label="Cerrar la foto"><img [src]="cofre.url(f)" [alt]="cofre.alt(f)" /></button> }`,
  styles: `.blanco{color:#fff;margin-top:4px}.collage{position:relative;width:100%;max-width:360px;height:min(44dvh,350px);margin:18px 0 10px}
    .collage button{position:absolute;padding:0;border:0;background:none;aspect-ratio:1}.collage img{width:100%;height:100%;object-fit:cover;box-shadow:0 5px 20px #0007}
    ol{list-style:none;margin:0;padding:0;display:grid;gap:9px;font-size:17px;font-weight:600}li span{margin-right:9px}
    .entera{position:fixed;inset:0;z-index:5;border:0;padding:12px;background:#111e;display:grid;place-items:center;animation:ap .3s}.entera img{max-width:100%;max-height:88dvh}@keyframes ap{from{opacity:0}}`,
})
export class EFotos {
  readonly e = input.required<EscenaFotos>();
  readonly cofre = inject(Cofre);
  readonly ver = signal<string | null>(null);
  readonly sitios = SITIOS;
  constructor() {
    const gestos = inject(Gestos);
    effect(() => { gestos.tapa = this.ver() ? () => this.ver.set(null) : null; });
    inject(DestroyRef).onDestroy(() => (gestos.tapa = null));
  }
}

const FUNDAS = [
  ['#ff5a3c', '#ffd23f', '#1e1e1e'], ['#7a1fd1', '#ff5fb0', '#fff'], ['#0aa7c2', '#d6fbff', '#10323a'],
  ['#ffb3d1', '#8d7cff', '#2a1450'], ['#1b6cf2', '#39d0c6', '#fff'], ['#16331c', '#9ccf4a', '#fff'],
];
@Component({
  selector: 'e-mazo', imports: [LateralDirective], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="centro"><h2 class="t3 in">{{ e().titulo }}</h2><p class="s in blanco" style="--d:.3">{{ e().sub }}</p>
      <div class="mazo in" style="--d:.5" role="group" aria-label="Mazo de recuerdos" [lateral]="lateral" (click)="pasa(-1)">
      @for (d of e().discos; track d.t) { @let pos = lugar($index);
        <div class="funda" [class.fuera]="$index < i()" [class.agarrada]="$index === i() && dx() !== 0" [style.--p]="pos" [style.--x]="$index === i() ? dx() : 0" [style.--l]="lados[$index]" [style.z-index]="20 - pos" [style.--a]="fundas[$index][0]" [style.--b]="fundas[$index][1]" [style.color]="fundas[$index][2]"><span>{{ $index + 1 }}</span><b>{{ d.t }}</b></div> }</div>
      <button type="button" class="pista in" style="--d:1" (click)="pasa(-1)">{{ ultimo() ? 'Volver a la primera' : '← Desliza para explorar →' }}</button>
      <div class="in" style="--d:1.2">@for (d of [actual()]; track d.t) { <div class="pie"><p class="s num">{{ i() + 1 }} de {{ e().discos.length }}</p><h3 class="t2">{{ d.t }}</h3><p class="s">{{ d.s }}</p></div> }</div></div>`,
  styles: `.blanco{color:#fff;margin:5px 0 24px}.mazo{position:relative;width:min(66vw,34dvh);aspect-ratio:1;cursor:grab}
    .funda{position:absolute;inset:0;padding:16px;text-align:left;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;box-shadow:0 4px 22px #0006;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .35s .1s;
      background:radial-gradient(70% 55% at 82% 18%,var(--b),transparent 72%),repeating-radial-gradient(circle at 100% 0,transparent 0 22px,#0000001c 22px 44px),var(--a);
      transform:translate(calc(var(--p)*3px + var(--x)*1px),calc(var(--p)*-5px)) rotate(calc(var(--p)*1.4deg + var(--x)*.06deg))}
    .agarrada{transition:none}.fuera{transform:translate(calc(var(--l)*130vw),0) rotate(calc(var(--l)*18deg));opacity:0;pointer-events:none}.funda span{font:italic 900 34px/1 var(--ancha);font-stretch:70%}.funda b{font:900 10vw/.93 var(--ancha);font-stretch:84%;letter-spacing:-.035em}
    .pista{border:0;background:none;color:#fff;font:600 13px var(--texto);padding:12px 20px;margin:4px 0;min-height:44px}h3{margin:3px 0 6px}.s{max-width:280px;margin-inline:auto}.pie{min-height:84px;animation:cambia .35s both}@keyframes cambia{from{opacity:0;transform:translateY(6px)}}`,
})
export class EMazo {
  readonly e = input.required<EscenaMazo>();
  readonly i = signal(0);
  readonly dx = signal(0);
  readonly lados: number[] = [];
  readonly actual = computed(() => this.e().discos[this.i()]);
  readonly ultimo = computed(() => this.i() === this.e().discos.length - 1);
  readonly fundas = FUNDAS;
  /** La funda de arriba va pegada al dedo y sale por el lado hacia el que se empuja. */
  readonly lateral: Lateral = {
    sigue: (dx) => this.dx.set(dx),
    suelta: (hacia) => { this.dx.set(0); if (hacia) this.pasa(hacia); },
  };
  lugar(n: number): number { return Math.min(3, Math.max(0, n - this.i())); }
  pasa(lado: number): void {
    this.lados[this.i()] = lado;
    this.i.update((i) => (i + 1) % this.e().discos.length);
  }
}
