# Luz y sombra

![Portada de «Luz y sombra»](cover.svg)

**Acordes mayores y menores de oído, en tu instrumento** · paso 6 del recorrido · oído · 5 min · dificultad media

Escucha un acorde y decide: ¿luz o sombra? Solo, en una progresión y tocando su 3ª en tu guitarra, bajo o teclado, con los
acordes que más usan los temas.

## Objetivo

Reconocer de oído si un acorde es mayor o menor, solo y dentro de una progresión, y encontrar en tu instrumento la 3ª que se oyó.

## Contenido

1. **Una sola nota cambia.** Mayor y menor comparten la 1ª y la 5ª. Solo cambia la 3ª: 4 medios tonos en el mayor, 3 en el menor.
2. **Luz y sombra.** Muchas personas oyen el mayor más abierto o luminoso y el menor más oscuro o melancólico.
3. **En tu instrumento.** En la guitarra, de mayor a menor un solo dedo baja un traste; en el teclado, la tecla del medio baja
   una; en el bajo, la 3ª menor queda un traste antes que la mayor.
4. **Escucha la 3ª.** Cada acorde suena junto y después en arpegio (1ª, 3ª, 5ª): la segunda nota del arpegio es la 3ª.
5. **En una progresión.** El acorde menor se oye como una sombra entre los mayores.

## Actividad

Diez preguntas en tres tipos mezclados:

- **¿Mayor o menor?** Suena un acorde en tu instrumento. Al responder se ve en el instrumento, con la 3ª destacada, y suena el
  acorde opuesto para comparar.
- **En una progresión.** Suenan cuatro acordes (progresiones sintéticas de grados comunes: I–V–vi–IV, I–vi–IV–V…); la casilla
  que suena se ilumina y hay que decir si el marcado es mayor o menor.
- **Toca la 3ª que oíste.** Suena un acorde con su raíz marcada en el instrumento: hay que tocar su 3ª, la mayor o la menor.

Por etapas (C87): rondas 1 a 4, G, A, D, C, E, Em y Am en su forma abierta; 5 a 7, los mismos en otra posición (en guitarra,
con cejilla; en teclado, invertidos; en bajo, con la 3ª arriba); 8 a 10, también F, B, Bm, Dm, F#m, C#m, Bb y F#.

## Evaluación

Retroalimentación inmediata con el nombre del acorde, sus notas en el instrumento y el acorde opuesto para comparar; al final,
el puntaje y un repaso de los errores.

## Prerrequisitos

- [Escalera del acorde](../lo-arpeggios/README.md): la 3ª mayor y la 3ª menor dentro del arpegio.

Prepara para: —.

## Uso

```js
import { mount } from "@saul-music/lo-major-minor-ear";
import metadata from "@saul-music/lo-major-minor-ear/metadata.json";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/lo-major-minor-ear/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata, cover, next, instrument: "guitar" });
```

Todo es opcional salvo `metadata`: `sampler` es la música (sin él, el juego funciona en silencio; el
playground usa `createSampler` de `@saul-music/audio` con las muestras de guitarra de nailon), `sfx` los efectos
de juego (`createSfx`), `cover` la portada de la pantalla de título y `next` (`{ title, go }`) el botón «Siguiente»
de la pantalla de resultados e `instrument` (`guitar`, `keyboard` o `bass`; guitarra si no llega). El récord y las estrellas se guardan en el navegador (`localStorage`).

## Estructura

- `metadata.json`: metadatos (subconjunto de IEEE LOM) y componentes pedagógicos.
- `src/theory.js`: lógica pura de las preguntas, probada en `test/` con Vitest.
- `src/index.js`: la vista (tarjeta, figura y sonido) sobre el cuestionario de `@saul-music/lo-kit`.
- `cover.svg`: portada de la galería.

## Licencia

CC BY 4.0, © 2026 Acordia (SAÚL música): puedes usarlo y adaptarlo dando crédito. Ver [`NOTICE.md`](../../NOTICE.md) y [`LICENSE`](../../LICENSE).
