# Enarmonía: mismo sonido, otro nombre

![Portada de «Enarmonía: mismo sonido, otro nombre»](cover.svg)

**Sostenido o bemol: los dos nombres de cada tecla negra** · paso 3 del recorrido · guitarra, teclado o bajo · 5 min · dificultad baja

Eb y D# suenan igual: son el mismo lugar en tu guitarra con dos nombres. Aprende a reconocer los dos y por qué un tema usa uno u otro.

## Objetivo

Reconocer los dos nombres de cada tecla negra (C# = Db, D# = Eb, F# = Gb, G# = Ab, A# = Bb), encontrarlos en tu guitarra y saber que la tonalidad del tema decide cuál se escribe.

## Contenido

1. **Una tecla, dos nombres.** La nota entre C y D es C subida medio tono (C#) o D bajada medio tono (Db). Suenan igual: se llaman notas enarmónicas.
2. **Las cinco teclas negras.** C# o Db, D# o Eb, F# o Gb, G# o Ab, A# o Bb. Del traste 0 al 4 están las cinco teclas negras, en las seis cuerdas.
3. **¿Quién elige el nombre?.** La tonalidad del tema. Un tema en E mayor escribe sostenidos (F#m, G#m); uno en Eb mayor, bemoles (Bb, Ab). Un mismo tema no mezcla los dos.
4. **Curiosidad: E# y B#.** Existen E# (suena como F), B# (como C), Fb (como E) y Cb (como B). Aparecen en teoría y en algunas partituras, pero no en los temas de la Biblioteca.

En teclado y bajo, los metadatos traen su variante (`variants.keyboard` y `variants.bass`).

## Actividad

Diez preguntas: tocar en el mástil una nota escrita con sostenido o con bemol, y decir el otro nombre de una tecla negra.

## Evaluación

Retroalimentación inmediata con la nota en tu guitarra, sus dos nombres y su sonido; si tocas otra, te dice cuál tocaste. Al final, el puntaje y un repaso de los errores.

## Prerrequisitos

- [Ladrillos de la armonía](../lo-intervals/README.md): medio tono y tono en tu instrumento.

Prepara para: [Eco en el mástil](../lo-fretboard-notes/README.md).

## Uso

```js
import { mount } from "@saul-music/lo-enharmonic-spelling";
import metadata from "@saul-music/lo-enharmonic-spelling/metadata.json";
import { forInstrument } from "@saul-music/lo-kit";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/instruments/style.css";
import "@saul-music/lo-enharmonic-spelling/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata: forInstrument(metadata, "bass"), cover, next, instrument: "bass" });
```

Todo es opcional salvo `metadata`. `instrument` es `guitar` (por omisión), `keyboard` o `bass`. Ver [Ladrillos de la armonía](../lo-intervals/README.md#uso) para el detalle de `sampler`, `sfx`, `cover` y `next`.

## Estructura

- `metadata.json`: metadatos (subconjunto de IEEE LOM) y componentes pedagógicos, con sus variantes por instrumento.
- `src/theory.js`: lógica pura de las preguntas, probada en `test/` con Vitest.
- `src/index.js`: la vista (tarjeta, instrumento y sonido) sobre el cuestionario de `@saul-music/lo-kit`; las preguntas que se
  tocan usan `tapAnswer` de `@saul-music/instruments`.
- `cover.svg`: portada de la galería.

## Licencia

CC BY 4.0, © 2026 Acordia (SAÚL música): puedes usarlo y adaptarlo dando crédito. Ver [`NOTICE.md`](../../NOTICE.md) y [`LICENSE`](../../LICENSE).
