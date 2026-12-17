# Ladrillos de la armonía

![Portada de «Ladrillos de la armonía»](cover.svg)

**Medio tono, tono e intervalos** · paso 2 del recorrido · guitarra, teclado o bajo · 5 min · dificultad baja

Los acordes se arman con distancias fijas entre notas. Aprende a medirlas en tu guitarra: medio tono, tono, 3ª menor y mayor, 5ª justa y octava, también de oído.

## Objetivo

Medir distancias entre notas en tu guitarra: tocar medio tono y un tono arriba o abajo, contar medios tonos y reconocer de oído la 3ª menor, la 3ª mayor, la 5ª justa y la octava.

## Contenido

1. **Las piezas de un acorde.** C mayor es C, E y G: de C a E hay cuatro medios tonos y de E a G, tres. Esas distancias son los ladrillos de la armonía.
2. **Medio tono y tono.** Medio tono es la distancia más corta: el traste vecino en la guitarra. Dos medios tonos hacen un tono. Entre E y F, y entre B y C, no hay tecla negra: ya están a medio tono.
3. **Contar distancias.** Medio tono (1), tono (2), 3ª menor (3), 3ª mayor (4), 5ª justa (7) y octava (12): se cuentan en medios tonos.
4. **La 3ª, mayor o menor.** Con 3ª mayor el acorde suena luminoso; con 3ª menor, más oscuro. Es lo que separa un acorde mayor de uno menor.
5. **La 5ª justa.** Siete medios tonos. En la guitarra: la cuerda siguiente, dos trastes más arriba (entre la 3ª y la 2ª cuerda, tres). Es la base de los acordes de quinta.

En teclado y bajo, los metadatos traen su variante (`variants.keyboard` y `variants.bass`).

## Actividad

Diez preguntas de tres tipos: tocar en el mástil medio tono o un tono arriba o abajo de una nota, contar los medios tonos entre dos notas marcadas y nombrar un intervalo de oído.

## Evaluación

Retroalimentación inmediata con las notas en tu guitarra, cada paso contado y el sonido; si tocas otra nota, te dice cuál tocaste. Al final, el puntaje y un repaso de los errores.

## Prerrequisitos

- [Do es C](../lo-american-notation/README.md): leer las notas en clave americana, con # y b.

Prepara para: [Enarmonía: mismo sonido, otro nombre](../lo-enharmonic-spelling/README.md), [Escalera del acorde](../lo-arpeggios/README.md).

## Uso

```js
import { mount } from "@saul-music/lo-intervals";
import metadata from "@saul-music/lo-intervals/metadata.json";
import { forInstrument } from "@saul-music/lo-kit";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/instruments/style.css";
import "@saul-music/lo-intervals/style.css";

const unmount = mount(document.getElementById("juego"), { sampler, sfx, metadata: forInstrument(metadata, "bass"), cover, next, instrument: "bass" });
```

Todo es opcional salvo `metadata`. `instrument` es `guitar` (por omisión), `keyboard` o `bass`. `sampler` es la música (sin él, el juego funciona en silencio; el playground usa `createSampler` de `@saul-music/audio`), `sfx` los efectos de juego (`createSfx`), `cover` la portada de la pantalla de título y `next` (`{ title, go }`) el botón «Siguiente» de la pantalla de resultados. El récord y las estrellas se guardan en el navegador (`localStorage`).

## Estructura

- `metadata.json`: metadatos (subconjunto de IEEE LOM) y componentes pedagógicos, con sus variantes por instrumento.
- `src/theory.js`: lógica pura de las preguntas, probada en `test/` con Vitest.
- `src/index.js`: la vista (tarjeta, instrumento y sonido) sobre el cuestionario de `@saul-music/lo-kit`; las preguntas que se
  tocan usan `tapAnswer` de `@saul-music/instruments`.
- `cover.svg`: portada de la galería.

## Licencia

CC BY 4.0, © 2026 Acordia (SAÚL música): puedes usarlo y adaptarlo dando crédito. Ver [`NOTICE.md`](../../NOTICE.md) y [`LICENSE`](../../LICENSE).
