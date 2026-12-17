# @saul-music/lo-figures

Las figuras de una diapositiva de teoría musical: teclado y mástil marcados, diagramas de acorde (guitarra, teclado y bajo),
tablas, nombres de acorde, el círculo de letras, compases como los dibuja «Lee los compases» (con los tiempos, golpe, sigue y
silencio, y un botón para oírlos) y varias figuras juntas.

El paquete **dibuja**; no trae lecciones ni contenido. Quien lo integra pone los datos y el sonido.

```js
import { figureNode, figureProblems } from "@saul-music/lo-figures";
import "@saul-music/lo-figures/style.css";

const figure = { type: "bars", name: "Dos golpes", bars: [["C", "G"]], timeline: true, play: true };
figureProblems(figure);                       // [] si está bien formada
host.append(figureNode(figure, "guitar", { sound, voiced, resume }));
```

`ctx` (todo opcional): `sound` (`chord`, `click`, `preload`, `isReady`, `progress`, `onProgress`), `voiced(shape)`, `resume()`, `play(midi)`,
`isPublished(slug)` y `hrefOf(slug)` para el enlace de la figura «En un tema».

## Tipos

`keyboard`, `notes`, `table`, `chords` (se convierte solo al teclado o al bajo), `keychords`, `basschords`, `instrument`, `try`, `song`,
`progression`, `cycle`, `bars`, `names` y `stack` (varias figuras). La forma de cada una está en `figureProblems`.

## Licencia

CC BY 4.0, con crédito a Acordia (SAÚL música). Las lecciones que usan estas figuras no están incluidas.
