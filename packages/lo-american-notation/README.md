# Do es C

![Portada de «Do es C»](cover.svg)

**Clave americana y nombres latinos** · paso 1 del recorrido · guitarra, teclado o bajo · 4 min · dificultad fácil

Las notas se escriben con letras en todo el mundo. Aprende a pasar de C D E a Do Re Mi y de vuelta, y a encontrarlas en tu
instrumento.

## Objetivo

Leer y escribir las notas en clave americana (C, D, E, F, G, A, B, con # y b), decir su nombre latino y encontrarlas en tu
guitarra, teclado o bajo.

## Contenido

1. **Siete letras.** C D E F G A B se dicen Do Re Mi Fa Sol La Si. Es la notación que se usa en todo el mundo: cifrados, canciones, apps.
2. **Sostenido y bemol.** # se dice sostenido y sube medio tono (C# = Do sostenido). b se dice bemol y baja medio tono (Bb = Si bemol).
3. **Un círculo de siete.** Después de G vuelve A, y antes de A viene G: el alfabeto musical tiene solo siete letras y da la vuelta.
4. **Se escribe en letras, se dice en español.** En Acordia siempre escribimos en clave americana. Al hablar, puedes decirla con su nombre latino.
5. **En tu instrumento.** En guitarra y bajo, las siete notas están del traste 0 al 3; en el teclado, son las teclas blancas
   (C, a la izquierda del grupo de dos negras). El texto cambia con el instrumento (`variants` de los metadatos, O30).

## Actividad

Diez preguntas (O37): encontrar la nota en el instrumento (4 de cada 10: se responde tocando el mástil o el teclado), de letra
a nombre latino, de nombre a letra (con la nota marcada en el instrumento) y qué letra viene antes o después.

## Evaluación

Retroalimentación inmediata con la nota en el instrumento y su sonido; si se toca otra, dice cuál se tocó y dónde estaba la
pedida. Al final, el puntaje y un repaso de los errores.

## Prerrequisitos

- Ninguno: es el primer juego del recorrido.

Prepara para: [Ladrillos de la armonía](../lo-intervals/README.md).

## Uso

```js
import { mount } from "@saul-music/lo-american-notation";
import metadata from "@saul-music/lo-american-notation/metadata.json";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/instruments/style.css";
import "@saul-music/lo-american-notation/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata, cover, next, instrument: "bass" });
```

Todo es opcional salvo `metadata`. `instrument` es `guitar` (por omisión), `keyboard` o `bass`, y conviene pasar los
metadatos de esa variante (`forInstrument(metadata, instrument)` de `@saul-music/lo-kit`). `sampler` es la música (sin él, el juego funciona en silencio; el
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
