# Escalera del acorde

![Portada de «Escalera del acorde»](cover.svg)

**Arpegios: 1ª, 3ª, 5ª y 8ª, en tu instrumento** · paso 5 del recorrido · guitarra, teclado o bajo · 5 min · dificultad media

Un acorde es una escalera de cuatro peldaños: 1ª, 3ª, 5ª y la octava. Ármala en tu guitarra con los acordes que más usan los temas, mayores y menores.

## Objetivo

Armar en tu guitarra (o teclado, o bajo) el arpegio 1ª – 3ª – 5ª – 8ª de los acordes mayores y menores más usados, y reconocer
qué paso ocupa cada nota.

## Contenido

1. **La 1ª.** Es la raíz: la nota que le da nombre al acorde. En D mayor, la 1ª es D.
2. **La 3ª.** Decide el color: a 4 medios tonos de la raíz es mayor (D – F#); a 3 es menor (D – F).
3. **La 5ª.** Está a 7 medios tonos de la raíz (5ª justa) y es igual en mayor y en menor: en D, es A.
4. **La 8ª.** La octava es la raíz otra vez, 12 medios tonos más arriba. Mismo nombre, más aguda.
5. **La escalera en tu instrumento.** De grave a agudo, dentro de una octava. D mayor en la guitarra: D en la 4ª cuerda al
   aire, F# en el traste 4, A en la 3ª cuerda, traste 2, y D en la 2ª, traste 3.

## Actividad

Diez preguntas de tres tipos, en tu instrumento:

- **Arma el arpegio:** tocar la 1ª, la 3ª, la 5ª y la 8ª en orden; la escalera se llena con cada acierto. Una raíz tan aguda que
  la escalera no cabe, o la nota pedida en otra octava, no cuentan como error: se avisa y se sigue.
- **Toca la 3ª** (o la 5ª, o la 8ª) de una raíz marcada: vale en cualquier lugar más agudo que ella.
- **¿Qué paso es?:** la raíz y otra nota marcadas; 3ª, 5ª, 8ª o «No es del acorde» (a veces es una 2ª, una 4ª o una 6ª).

Los acordes salen por etapas: rondas 1 a 4, G, A, D, C, E, Em y Am; 5 a 7, también F, B, Bm y Dm; 8 a 10, también F#m, C#m, Bb
y F#. Tramos: guitarra hasta el traste 5, bajo hasta el 7, teclado de C3 a B4.

## Evaluación

Retroalimentación inmediata: la escalera se llena con cada acierto, la respuesta se marca en tu instrumento y suenan el arpegio
y el acorde; si tocas otra nota, te dice cuál tocaste. Al final, el puntaje y un repaso de los errores.

## Prerrequisitos

- [Ladrillos de la armonía](../lo-intervals/README.md): medios tonos e intervalos (3ª mayor, 3ª menor, 5ª justa).

Prepara para: [Luz y sombra](../lo-major-minor-ear/README.md), [Manos de acorde](../lo-chord-shapes/README.md).

## Uso

```js
import { mount } from "@saul-music/lo-arpeggios";
import metadata from "@saul-music/lo-arpeggios/metadata.json";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/lo-arpeggios/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata, cover, next, instrument: "guitar" });
```

Todo es opcional salvo `metadata`: `instrument` es `guitar` (por omisión), `keyboard` o `bass`; `sampler` es la música (sin él, el juego funciona en silencio; el
playground usa `createSampler` de `@saul-music/audio` con las muestras de guitarra de nailon), `sfx` los efectos
de juego (`createSfx`), `cover` la portada de la pantalla de título y `next` (`{ title, go }`) el botón «Siguiente»
de la pantalla de resultados. El récord y las estrellas se guardan en el navegador (`localStorage`).

## Estructura

- `metadata.json`: metadatos (subconjunto de IEEE LOM) y componentes pedagógicos.
- `src/theory.js`: lógica pura de las preguntas, probada en `test/` con Vitest.
- `src/index.js`: la vista (tarjeta, figura y sonido) sobre el cuestionario de `@saul-music/lo-kit`.
- `cover.svg`: portada de la galería.

## Licencia

CC BY 4.0, © 2026 Acordia (SAÚL música): puedes usarlo y adaptarlo dando crédito. Ver [`NOTICE.md`](../../NOTICE.md) y [`LICENSE`](../../LICENSE).
