# Manos de acorde

![Portada de «Manos de acorde»](cover.svg)

**Formas de acordes en la guitarra** · paso 7 del recorrido · guitarra, teclado o bajo · 6 min · dificultad media

Cada acorde tiene su forma en el mástil. Arma los acordes que más se usan, reconócelos por su forma y di qué nota suena en cada cuerda; al final, F y Bm con cejilla.

## Objetivo

Tocar en el mástil y reconocer las formas de los acordes mayores y menores que más se usan (G, C, D, Em, Am, A, E, Dm, y F y
Bm con cejilla), y decir qué nota del acorde suena en cada cuerda.

## Contenido

1. **Cómo se lee un diagrama.** Las líneas verticales son las cuerdas (la 6ª, la más grave, a la izquierda) y las horizontales, los trastes. Los puntos son los dedos; ○ es cuerda al aire (traste 0) y × no se toca.
2. **Del diagrama al mástil.** Cada punto del diagrama es un lugar del mástil: la misma cuerda y el mismo traste. Se toca cuerda por cuerda para oír que todas suenan.
3. **Una forma, tres notas.** Toda forma repite, en distintas cuerdas, solo las notas del acorde: la 1ª, la 3ª y la 5ª.
4. **La cejilla.** En F y Bm el índice aprieta todas las cuerdas en un mismo traste: es la cejilla. Los otros dedos arman la forma encima.

## Actividad (O43)

Diez preguntas por etapas, de tres tipos mezclados:

- **Arma el acorde (4 de cada 10).** El nombre y el mástil vacío, del traste 0 al 4, sin diagrama a la vista: se tocan las
  notas del acorde donde se quiera y en cualquier orden, porque se juzga la nota y no el lugar (O60); la pregunta termina
  cuando suenan todas (G vale como 3 2 0 0 0 3 y como 3 2 0 0 3 3). Cada toque suena y queda marcado; una nota que no es del
  acorde cierra la pregunta y muestra una forma habitual, con la cejilla en F y Bm. El botón «Pista» (a pedido, nunca de
  entrada) dice qué notas lleva el acorde y, en guitarra, muestra el diagrama de una forma.
- **¿Qué acorde es? (3 de 10).** El diagrama, con cuatro alternativas de la etapa y, si existe, el mismo acorde en la otra
  calidad (E y Em).
- **¿Qué nota suena en esta cuerda? (3 de 10).** La forma en el mástil con un lugar marcado: al responder se ven todas las
  notas.

Las etapas: rondas 1 a 4, G, C, D, Em y Am; 5 a 7, también A, E y Dm; 8 a 10, también F y Bm (la mitad de las veces sale uno
de los nuevos). Las formas son las de chords-db que muestra el sitio. Sin séptimas: se ven en el Intermedio.

## Evaluación

Retroalimentación inmediata: cada toque suena y el acorde suena cuerda por cuerda y junto; una nota ajena al acorde muestra una forma habitual.
Al final, el puntaje y un repaso de los errores.

## En teclado y bajo (O30, O43)

El juego recibe el instrumento en `mount` (`instrument`), con los mismos acordes y etapas:

- **Teclado.** Armar es tocar sus tres teclas, en cualquier orden y octava; las otras preguntas muestran las teclas. Portada
  `cover-keyboard.svg`.
- **Bajo.** Armar es tocar el arpegio (la 3ª, la 5ª y la 8ª) desde la raíz marcada, la más grave que se pueda; una nota del
  acorde en otra octava no cuenta como error. Portada `cover-bass.svg`.

## Prerrequisitos

- [Escalera del acorde](../lo-arpeggios/README.md): la 1ª, la 3ª y la 5ª de los acordes mayores y menores.

Prepara para: [Pulso](../lo-strum-rhythm/README.md).

## Uso

```js
import { mount } from "@saul-music/lo-chord-shapes";
import metadata from "@saul-music/lo-chord-shapes/metadata.json";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/lo-chord-shapes/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata, cover, next, instrument: "guitar" });
```

Todo es opcional salvo `metadata`: `sampler` es la música (sin él, el juego funciona en silencio; el
playground usa `createSampler` de `@saul-music/audio` con las muestras del instrumento), `sfx` los efectos
de juego (`createSfx`), `cover` la portada de la pantalla de título y `next` (`{ title, go }`) el botón «Siguiente»
de la pantalla de resultados. El récord y las estrellas se guardan en el navegador (`localStorage`).

## Estructura

- `metadata.json`: metadatos (subconjunto de IEEE LOM) y componentes pedagógicos.
- `src/theory.js`: lógica pura de las preguntas, probada en `test/` con Vitest.
- `src/index.js`: la vista (tarjeta, figura y sonido) sobre el cuestionario de `@saul-music/lo-kit`.
- `cover.svg`: portada de la galería.
- `data/chords.json`: subconjunto de chords-db (MIT, ver `data/LICENSE-chords-db.txt`).

## Licencia

CC BY 4.0, © 2026 Acordia (SAÚL música): puedes usarlo y adaptarlo dando crédito. Ver [`NOTICE.md`](../../NOTICE.md) y [`LICENSE`](../../LICENSE).
