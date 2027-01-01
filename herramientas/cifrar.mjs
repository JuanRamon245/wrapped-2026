// Cifra los textos y las fotos de ../contenido y los deja en public/d.
// Al repositorio solo llegan estos archivos cifrados; la clave se queda en ../contenido/clave.txt
import { execFile } from 'node:child_process';
import { createHash, pbkdf2Sync, randomBytes, webcrypto } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { extname, basename, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const origen = resolve(aqui, '../../contenido');
const destino = resolve(aqui, '../public/d');
const VUELTAS = 310_000;
const TIPOS = { '.webp': 'image/webp', '.mp4': 'video/mp4' };
const FFMPEG = process.env.FFMPEG ?? ['C:/Program Files/Krita (x64)/bin/ffmpeg.exe'].find(existsSync) ?? 'ffmpeg';

const rutaClave = `${origen}/clave.txt`;
if (!existsSync(rutaClave)) writeFileSync(rutaClave, randomBytes(12).toString('base64url'));
const clave = readFileSync(rutaClave, 'utf8').trim();
if (clave.length < 8) throw new Error('La clave de contenido/clave.txt debe tener al menos 8 caracteres');

// Al azar y guardada aparte: es pública, así que no puede dar pistas de la clave.
const rutaSal = `${origen}/sal.txt`;
if (!existsSync(rutaSal)) writeFileSync(rutaSal, randomBytes(16).toString('hex'));
const sal = Buffer.from(readFileSync(rutaSal, 'utf8').trim(), 'hex');
if (sal.length !== 16) throw new Error('contenido/sal.txt está dañado: bórralo y vuelve a ejecutar');
const bruta = pbkdf2Sync(clave, sal, VUELTAS, 32, 'sha256');
const llave = await webcrypto.subtle.importKey('raw', bruta, 'AES-GCM', false, ['encrypt']);
const huella = (...partes) => {
  const h = createHash('sha256').update(bruta);
  for (const p of partes) h.update(p);
  return h.digest();
};
// El vector sale del propio contenido: si una foto no cambia, su archivo cifrado tampoco.
const cifra = async (datos) => {
  const iv = huella('iv', datos).subarray(0, 12);
  return Buffer.concat([iv, Buffer.from(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, datos))]);
};

const { escenas, alt, canciones = {} } = await import(pathToFileURL(`${origen}/contenido.mjs`).href);
const texto = JSON.stringify(escenas);

mkdirSync(destino, { recursive: true });
for (const f of readdirSync(destino)) if (f.endsWith('.bin')) rmSync(`${destino}/${f}`);

const medios = {};
let total = 0;
for (const f of readdirSync(`${origen}/medios`)) {
  const id = basename(f, extname(f));
  if (!texto.includes(`"${id}"`)) continue; // solo se publica lo que se usa
  const datos = await cifra(readFileSync(`${origen}/medios/${f}`));
  const nombre = huella('nombre', id).toString('hex').slice(0, 16);
  writeFileSync(`${destino}/${nombre}.bin`, datos);
  medios[id] = { f: nombre, t: TIPOS[extname(f)], alt: alt[id] ?? '' };
  total += datos.length;
}

// De cada canción solo se guarda el trozo que suena, con todas al mismo volumen y con entrada y salida suaves.
const temas = new Set(escenas.map((e) => e.tema));
const carpeta = `${origen}/musica`;
const puestas = existsSync(carpeta) ? readdirSync(carpeta).filter((f) => /\.(mp3|m4a|aac|ogg|opus|wav|flac|webm|mp4)$/i.test(f)) : [];
const prepara = async (f) => {
  const tema = basename(f, extname(f)).toLowerCase().replace(/[\s_-]+/g, '');
  if (!temas.has(tema)) { console.warn(`Aviso: «${f}» no se usa. Nombres posibles: ${[...temas].join(', ')}`); return; }
  const { desde = 0, dura = 75 } = { ...canciones.porDefecto, ...canciones[tema] };
  const mp3 = await new Promise((bien, mal) => execFile(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-threads', '1', '-ss', `${desde}`, '-t', `${dura}`, '-i', `${carpeta}/${f}`, '-vn', '-map_metadata', '-1',
    '-af', `loudnorm=I=-15:TP=-1.5:LRA=11,afade=t=in:d=0.6,areverse,afade=t=in:d=2,areverse`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '112k', '-f', 'mp3', 'pipe:1'], { maxBuffer: 64e6, encoding: 'buffer' },
    (e, salida) => e || !salida.length ? mal(new Error(`No he podido preparar ${f}: ${e?.message ?? 'ha salido vacía'}`)) : bien(salida)));
  const datos = await cifra(mp3), nombre = huella('nombre', `cancion-${tema}`).toString('hex').slice(0, 16);
  writeFileSync(`${destino}/${nombre}.bin`, datos);
  medios[`cancion-${tema}`] = { f: nombre, t: 'audio/mpeg', alt: '' };
  total += datos.length;
};
// De dos en dos: más rápido sin ocupar todo el ordenador.
const cola = [...puestas];
await Promise.all([0, 1].map(async () => { for (let f; (f = cola.shift()); ) await prepara(f); }));

const faltan = new Set();
JSON.stringify(escenas, (k, v) => {
  const ids = ['foto', 'video', 'img', 'mini'].includes(k) ? [v] : k === 'fotos' ? v : [];
  for (const id of ids) if (id && !medios[id]) faltan.add(id);
  return v;
});
if (faltan.size) throw new Error(`No encuentro en contenido/medios: ${[...faltan].join(', ')}`);

writeFileSync(`${destino}/c.bin`, await cifra(Buffer.from(JSON.stringify({ escenas, medios }))));
writeFileSync(`${destino}/sello.json`, JSON.stringify({ sal: sal.toString('base64'), vueltas: VUELTAS }));
const suenan = Object.keys(medios).filter((m) => m.startsWith('cancion-')).length;
console.log(`${escenas.length} pantallas, ${Object.keys(medios).length - suenan} fotos y vídeos y ${suenan} canciones de ${temas.size}, todo cifrado (${(total / 1e6).toFixed(1)} MB)`);
