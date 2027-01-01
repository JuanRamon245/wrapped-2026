# Wrapped

Página web para el móvil, hecha con Angular. Los textos, las fotos y los vídeos van cifrados: sin la clave solo se ve una pantalla que la pide.

## Verla en el ordenador

```
npm install
npm start
```

## Cambiar el contenido

Los textos y las fotos originales están fuera de este repositorio, en la carpeta `../contenido`, y no deben subirse.

1. Cambia los textos en `../contenido/contenido.mjs`.
2. Si cambian las fotos, ejecuta `python ../contenido/preparar.py`.
3. Ejecuta `npm run contenido`. Vuelve a cifrarlo todo en `public/d` con la clave de `../contenido/clave.txt`.
4. Sube los cambios.

### Canciones

Se dejan en `../contenido/musica` con el nombre de la parte en la que suenan (`inicio.mp3`, `saga1.mp3`… `final.mp3`) y se ejecuta `npm run contenido`, que recorta el trozo elegido en `contenido.mjs`, iguala el volumen y lo cifra. Hace falta ffmpeg; si no está en el PATH, se indica con la variable `FFMPEG`. Donde no hay canción suena la música propia de la web.

## Publicarla en GitHub Pages

1. Sube el contenido de esta carpeta a la rama `main` de un repositorio.
2. En el repositorio, entra en Settings → Pages y elige **GitHub Actions** en Source.
3. Cada vez que subas algo a `main` se publica sola en `https://USUARIO.github.io/REPOSITORIO/`.

El enlace que hay que compartir lleva la clave al final, detrás de una almohadilla: `https://USUARIO.github.io/REPOSITORIO/#CLAVE`. Lo que va detrás de `#` no se envía al servidor.
