import { Injectable, signal } from '@angular/core';
import { Escena } from './modelo';

interface Medio { f: string; t: string; alt: string }
interface Contenido { escenas: Escena[]; medios: Record<string, Medio> }

const deBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Descarga y descifra en el propio móvil los textos y las fotos. */
@Injectable({ providedIn: 'root' })
export class Cofre {
  private llave: CryptoKey | null = null;
  private medios: Record<string, Medio> = {};
  private readonly urls = new Map<string, ReturnType<typeof signal<string | null>>>();
  private readonly enCurso = new Map<string, Promise<void>>();
  readonly escenas = signal<Escena[]>([]);

  /** Devuelve false si la clave no abre el contenido. Lanza un error si falla la conexión. */
  async abre(clave: string): Promise<boolean> {
    const [sello, datos] = await Promise.all([this.baja('sello.json').then((r) => r.json()), this.baja('c.bin').then((r) => r.arrayBuffer())]);
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveKey']);
    this.llave = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: deBase64(sello.sal), iterations: sello.vueltas },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
    );
    let texto: ArrayBuffer;
    try {
      texto = await this.descifra(datos);
    } catch {
      return false;
    }
    const contenido: Contenido = JSON.parse(new TextDecoder().decode(texto));
    this.medios = contenido.medios;
    this.escenas.set(contenido.escenas);
    return true;
  }

  /** Dirección local de una foto o vídeo; null mientras llega. */
  url(id: string | undefined): string | null {
    return id ? this.hueco(id)() : null;
  }

  alt(id: string | undefined): string {
    return (id && this.medios[id]?.alt) || '';
  }

  /** Va trayendo las fotos en el orden en que saldrán, de dos en dos. */
  async adelanta(): Promise<void> {
    const cola: string[] = [];
    JSON.stringify(this.escenas(), (_, v) => {
      if (typeof v === 'string' && this.medios[v] && !cola.includes(v)) cola.push(v);
      return v;
    });
    const tira = async () => {
      for (let id = cola.shift(); id; id = cola.shift()) await this.trae(id);
    };
    await Promise.all([tira(), tira()]);
  }

  trae(id: string): Promise<void> {
    const medio = this.medios[id];
    const hueco = this.hueco(id);
    if (!medio || hueco()) return Promise.resolve();
    let p = this.enCurso.get(id);
    if (!p) {
      p = this.baja(`${medio.f}.bin`)
        .then((r) => r.arrayBuffer())
        .then((b) => this.descifra(b))
        .then((b) => hueco.set(URL.createObjectURL(new Blob([b], { type: medio.t }))))
        .catch((e) => console.error(`No se ha podido cargar ${id}`, e))
        .finally(() => this.enCurso.delete(id));
      this.enCurso.set(id, p);
    }
    return p;
  }

  /** Los datos de una canción, o null si esa parte no tiene. */
  async cancion(tema: string): Promise<ArrayBuffer | null> {
    const medio = this.medios[`cancion-${tema}`];
    return medio ? this.descifra(await (await this.baja(`${medio.f}.bin`)).arrayBuffer()) : null;
  }

  private hueco(id: string) {
    let s = this.urls.get(id);
    if (!s) this.urls.set(id, (s = signal<string | null>(null)));
    return s;
  }

  private async baja(archivo: string): Promise<Response> {
    const r = await fetch(`d/${archivo}`);
    if (!r.ok) throw new Error(`${archivo}: ${r.status}`);
    return r;
  }

  private descifra(datos: ArrayBuffer): Promise<ArrayBuffer> {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: datos.slice(0, 12) }, this.llave!, datos.slice(12));
  }
}
