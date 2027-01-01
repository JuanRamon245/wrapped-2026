import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild, viewChildren } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Cofre } from './cofre';
import { EFotos, EHito, EMazo, EPlaylist, ESaga, ESagas } from './escenas/album';
import { EFinal, ELogo, EResumen } from './escenas/cierre';
import { EAlma, EBillete, EFuturo, ESobre } from './escenas/juegos';
import { Marca } from './escenas/marca';
import { EContador, EEstado, EFrase, EIntro, ELista, EMundo, ENumero, ERodillo } from './escenas/textos';
import { Capa, FondoAnimado } from './fondo';
import { Gestos } from './gestos';
import { Escena, PASO, pocoMovimiento } from './modelo';
import { Musica } from './musica';

type Estado = 'cargando' | 'clave' | 'error' | 'listo' | 'viendo';
interface Hoja { id: number; e: Escena; desde: number }

const guardada = {
  lee: () => { try { return localStorage.getItem('wrapped-clave'); } catch { return null; } },
  pon: (c: string) => { try { localStorage.setItem('wrapped-clave', c); } catch { /* sin almacenamiento, se pedirá otra vez */ } },
};

@Component({
  selector: 'app-root',
  imports: [FondoAnimado, Marca, EIntro, EMundo, EFrase, EContador, ESagas, ESaga, ERodillo, ELista, ENumero, EPlaylist, EEstado, EHito, EFotos,
    EBillete, EMazo, ESobre, EFuturo, EAlma, ELogo, EResumen, EFinal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(window:keydown)': 'tecla($event)' },
})
export class App {
  private readonly cofre = inject(Cofre);
  private readonly musica = inject(Musica);
  private readonly fondo = viewChild(FondoAnimado);
  private readonly secciones = viewChildren<ElementRef<HTMLElement>>('hoja');
  private readonly escenario = viewChild<ElementRef<HTMLElement>>('escenario');
  private readonly gestos = inject(Gestos);

  /** En ordenador, la dirección de esta misma web para enseñarla dentro de un móvil dibujado; en el móvil, null. */
  readonly marco: SafeResourceUrl | null;
  readonly escala = signal(1);
  readonly estado = signal<Estado>('cargando');
  readonly claveMala = signal(false);
  readonly comprobando = signal(false);
  readonly hojas = signal<Hoja[]>([]);
  readonly llena = signal(false);
  readonly silencio = this.musica.silencio;
  readonly i = signal(0);
  readonly actual = computed(() => this.hojas().at(-1)?.e);
  readonly haySiguiente = computed(() => this.i() < this.cofre.escenas().length - 1);

  private id = 0;
  private moviendo = false;
  private cuadro = 0;
  private corrida = 0;
  private ignora = 0;
  private pendiente = 0;
  private asoma: { destino: number; e: Escena; desde: number } | null = null;

  constructor() {
    this.gestos.vertical = this.vertical;
    effect(() => { const z = this.escenario(); if (z) this.gestos.escucha(z.nativeElement); });
    const ancha = matchMedia('(min-width: 500px) and (pointer: fine)');
    // Al pasar de ordenador a vista de móvil, o al revés, se vuelve a cargar con la forma que toca.
    ancha.addEventListener('change', () => location.reload());
    if (!ancha.matches) { this.marco = null; void this.arranca(); return; }
    // El navegador no deja que una página se meta dentro de sí misma: la dirección tiene que ser distinta.
    const dentro = new URL(location.href);
    dentro.search = '?movil';
    this.marco = inject(DomSanitizer).bypassSecurityTrustResourceUrl(dentro.href);
    const mide = () => this.escala.set(Math.min(1, (innerHeight - 24) / 860));
    mide();
    addEventListener('resize', mide);
  }

  private async arranca(): Promise<void> {
    const enlace = decodeURIComponent(location.hash.slice(1));
    const clave = enlace || guardada.lee();
    if (clave) await this.prueba(clave, !enlace);
    else this.estado.set('clave');
  }

  async prueba(clave: string, callada = false): Promise<void> {
    this.comprobando.set(true);
    this.claveMala.set(false);
    try {
      if (await this.cofre.abre(clave.trim())) {
        guardada.pon(clave.trim());
        this.estado.set('listo');
        void this.cofre.adelanta();
      } else {
        this.claveMala.set(!callada);
        this.estado.set('clave');
      }
    } catch (e) {
      console.error(e);
      this.estado.set('error');
    } finally {
      this.comprobando.set(false);
    }
  }

  recarga(): void { location.reload(); }

  empieza(): void {
    this.musica.arranca();
    this.estado.set('viendo');
    this.ir(0);
    // El 3D pesa: se trae mientras se ven las primeras pantallas, para que no haya que esperarlo.
    setTimeout(() => void import('./tres').catch(() => undefined), 5000);
  }

  siguiente(): void { if (this.haySiguiente()) this.ir(this.i() + 1); }
  anterior(): void { if (this.i() > 0) this.ir(this.i() - 1); }
  alterna(): void { this.musica.alterna(); }

  /** Cambia de pantalla: la nueva empuja a la anterior, hacia arriba al avanzar y hacia abajo al volver. */
  ir(destino: number): void {
    const e = this.cofre.escenas()[destino];
    if (!e || this.moviendo) return;
    const vieja = this.hojas().at(-1);
    const sentido = destino >= this.i() ? 1 : -1;
    const nueva: Hoja = { id: ++this.id, e, desde: this.asoma?.destino === destino ? this.asoma.desde : performance.now() };
    const arrastrada = this.corrida; // si viene de un deslizamiento, sigue desde donde lo ha dejado el dedo
    this.i.set(destino);
    this.llena.set(false);
    this.hojas.set(vieja ? [vieja, nueva] : [nueva]);
    this.musica.pon(e.musica, e.tema, this.cofre.escenas()[destino + 1]?.tema);

    if (!vieja) { this.fondo()!.capas = [this.capa(nueva, 0)]; return; }
    this.moviendo = true;
    const entraSale = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
    this.anima(arrastrada, -sentido, arrastrada ? PASO * 0.72 : PASO, arrastrada ? sale : entraSale, (y) => {
      this.secciones().forEach((s, k) => (s.nativeElement.style.transform = `translate3d(0,${(y + k * sentido) * 100}%,0)`));
      this.fondo()!.capas = [this.capa(vieja, y), this.capa(nueva, y + sentido)];
    }, () => {
      this.moviendo = false;
      this.corrida = 0;
      this.asoma = null;
      this.hojas.set([nueva]);
      this.fondo()!.capas = [this.capa(nueva, 0)];
      const luego = this.cofre.escenas()[destino + 1];
      if (luego) setTimeout(() => this.fondo()?.adelanta(luego.fondo), 500);
      const otra = this.pendiente;
      this.pendiente = 0;
      if (otra) setTimeout(() => this.ir(this.i() + otra));
    });
  }

  private readonly capa = (h: Pick<Hoja, 'e' | 'desde'>, arriba: number): Capa => ({ fondo: h.e.fondo, paleta: h.e.paleta, desde: h.desde, arriba });

  private anima(desde: number, hasta: number, dura: number, curva: (x: number) => number, pinta: (y: number) => void, acaba: () => void): void {
    cancelAnimationFrame(this.cuadro);
    if (pocoMovimiento()) dura = 1;
    let inicio = 0;
    // La colocación inicial va en el mismo fotograma en que se crea la hoja, para que no parpadee.
    const paso = (t: number) => {
      inicio ||= t;
      const x = Math.min(1, (t - inicio) / dura);
      pinta(desde + (hasta - desde) * curva(x));
      if (x < 1) this.cuadro = requestAnimationFrame(paso); else acaba();
    };
    this.cuadro = requestAnimationFrame(paso);
  }

  /** La pantalla va pegada al dedo y por el borde asoma el fondo de la que toca. */
  private corre(y: number): void {
    const h = this.hojas().at(-1), destino = this.i() + (y < 0 ? 1 : -1), e = this.cofre.escenas()[destino];
    if (!h) return;
    if (!e) y *= 0.25;
    if (e && this.asoma?.destino !== destino) this.asoma = { destino, e, desde: performance.now() };
    this.corrida = y;
    this.secciones().at(-1)!.nativeElement.style.transform = y ? `translate3d(0,${y * 100}%,0)` : '';
    this.fondo()!.capas = [this.capa(h, y), ...(e && y ? [this.capa(this.asoma!, y + (y < 0 ? 1 : -1))] : [])];
  }

  private readonly vertical = {
    sigue: (dy: number): void => {
      if (this.moviendo) { this.ignora = dy; return; }
      cancelAnimationFrame(this.cuadro);
      this.corre(Math.max(-0.9, Math.min(0.9, (dy - this.ignora) / innerHeight)));
    },
    suelta: (hacia: -1 | 0 | 1): void => {
      this.ignora = 0;
      // Un deslizamiento hecho antes de que acabe el anterior no se pierde: se hace a continuación.
      if (this.moviendo) { this.pendiente = -hacia; return; }
      const destino = this.i() - hacia;
      if (hacia && Math.sign(this.corrida) !== -hacia && this.cofre.escenas()[destino]) return this.ir(destino);
      this.anima(this.corrida, 0, 280, sale, (y) => this.corre(y), () => (this.asoma = null));
    },
  };

  tecla(ev: KeyboardEvent): void {
    if (this.estado() !== 'viendo') return;
    if (ev.key === 'ArrowDown') this.siguiente();
    else if (ev.key === 'ArrowUp') this.anterior();
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') this.gestos.lateral?.suelta(ev.key === 'ArrowLeft' ? 1 : -1, 0);
    else if (ev.key === 'Escape') this.gestos.tapa?.();
  }
}

const sale = (x: number) => 1 - (1 - x) ** 3;
