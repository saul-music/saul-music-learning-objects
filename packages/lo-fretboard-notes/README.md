# Eco en el mástil

![Portada de «Eco en el mástil»](cover.svg)

**Las notas de todo el mástil** · paso 4 del recorrido · guitarra · 5 min · dificultad fácil

Las notas de todo el mástil, por etapas: tocas una nota por su nombre, dices qué nota hay en un traste y buscas el eco de una
nota en otra cuerda.

## Objetivo

Saber qué nota hay en cada traste de la guitarra, del 0 al 12: tocar una nota por su nombre en una cuerda, nombrar la nota de
un traste y encontrar la misma nota en otra cuerda.

## Contenido

1. **Las cuerdas al aire.** De la más grave (6ª) a la más aguda (1ª), las cuerdas de la guitarra suenan E A D G B E. Desde ahí
   se cuenta cada nota.
2. **Medio tono por traste.** Cada traste sube medio tono. Entre dos letras vecinas hay un traste con sostenido o bemol (C, C#,
   D…), salvo entre E y F y entre B y C. En el traste 12 vuelve la nota de la cuerda al aire, una octava más aguda.
3. **La regla del traste 5.** El traste 5 de una cuerda suena igual que la cuerda vecina más aguda al aire (6ª en 5 = 5ª al
   aire). La excepción es la 3ª: se iguala con la 2ª en el traste 4.
4. **Una nota, muchos lugares.** La misma nota aparece en varias cuerdas: a veces con el mismo sonido exacto (unísono), a veces
   una o más octavas arriba o abajo. Dos cuerdas más arriba y dos trastes más allá está su octava.
5. **Por etapas.** El juego parte con las notas naturales hasta el traste 5, sigue hasta el traste 12 y termina con sostenidos y
   bemoles.

## Actividad

Diez preguntas en tres etapas (rondas 1 a 4, 5 a 7 y 8 a 10), mezclando tres tipos:

- **«Toca G en la 4ª cuerda».** La nota por su nombre, en la cuerda destacada. Tocarla en otra cuerda es un error que lo dice
  («Esa es G, pero en la 6ª cuerda»).
- **«¿Qué nota es?».** Un traste marcado y cuatro alternativas, escritas con el mismo signo que la pregunta (nunca las dos
  formas de una tecla negra).
- **El eco.** Una nota marcada sin nombre, para tocarla en la cuerda destacada. Tocar la marcada solo la hace sonar.

## Evaluación

Retroalimentación inmediata con el camino por la cuerda desde el aire («En la 4ª cuerda, desde D al aire: E en el 2, F en el 3 y
G en el 5»), el sonido de la nota y, en el eco, su relación de octava; al final, el puntaje y un repaso de los errores.

## En teclado y bajo (O30)

El juego recibe el instrumento en `mount` (`instrument`):

- **Teclado: «Eco en el teclado».** Las mismas tres preguntas con los grupos de teclas negras como guía: una octava con las
  blancas, después dos octavas (una sobre otra: «Toca G en la 2ª octava», y el eco en la otra octava) y al final las negras.
  Portada `cover-keyboard.svg`.
- **Bajo.** El mismo juego en el mástil de cuatro cuerdas (E A D G), sin la excepción del traste 5. Portada `cover-bass.svg`.

## Prerrequisitos

- [Enarmonía: mismo sonido, otro nombre](../lo-enharmonic-spelling/README.md): los dos nombres de cada tecla negra.

Prepara para: —.

## Uso

```js
import { mount } from "@saul-music/lo-fretboard-notes";
import metadata from "@saul-music/lo-fretboard-notes/metadata.json";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/lo-fretboard-notes/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata, cover, next });
```

Todo es opcional salvo `metadata`: `sampler` es la música (sin él, el juego funciona en silencio; el
playground usa `createSampler` de `@saul-music/audio` con las muestras de guitarra de nailon), `sfx` los efectos
de juego (`createSfx`), `cover` la portada de la pantalla de título y `next` (`{ title, go }`) el botón «Siguiente»
de la pantalla de resultados. El récord y las estrellas se guardan en el navegador (`localStorage`).

## Estructura

- `metadata.json`: metadatos (subconjunto de IEEE LOM) y componentes pedagógicos.
- `src/theory.js`: lógica pura de las preguntas, probada en `test/` con Vitest.
- `src/index.js`: las tres preguntas, sobre el motor de preguntas de `@saul-music/lo-kit` y el instrumento que se toca de
  `@saul-music/instruments` (`tapAnswer`).
- `cover.svg`: portada de la galería.

## Licencia

CC BY 4.0, © 2026 Acordia (SAÚL música): puedes usarlo y adaptarlo dando crédito. Ver [`NOTICE.md`](../../NOTICE.md) y [`LICENSE`](../../LICENSE).
