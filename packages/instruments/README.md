# @saul-music/instruments

El instrumento dibujado y tocable (O35): el mástil de la guitarra o del bajo y el teclado, para las diapositivas de una
lección y para los juegos. No es un juego: no trae `metadata.json` ni `mount`.

- `instrumentFigure({ instrument, mode, notes, ask, given, prompt, frets, keys, play })`: la figura de una diapositiva.
  - `mode: "explore"`: las `notes` van marcadas; tocar cualquier lugar lo hace sonar (`play(midi)`) y dice su nombre.
  - `mode: "try"` («Escúchala» en Aprende): pide la nota `ask`, sin puntaje. Si se acierta, se marca en verde con todos sus lugares
    del tramo; si no, dice qué se tocó y deja intentarlo de nuevo. «Ver la respuesta» la muestra. Con `given`, unas notas de
    partida van marcadas, y `prompt` reemplaza la consigna sin nombrar la nota pedida («Toca medio tono arriba de E», O38).
  - Se escribe con notas, no con posiciones: la misma figura sirve en guitarra, bajo y teclado. `frets` es el tramo de
    trastes (por defecto 0 a 4) y `keys` el del teclado (por defecto C4 a B4).
- `drawInstrument({ instrument, frets, keys, marks, onPick, focus, keyLabel, label })` (O37): el instrumento elegido para un
  juego: el mástil con su tramo de trastes o el teclado. Con `onPick`, cada lugar se toca y entrega `{ midi, string?, fret? }`;
  sin él, es solo un dibujo. `placeName(lugar)` lo nombra («5ª cuerda, traste 3») y `focusPlace` devuelve el foco tras redibujar.
- `tapAnswer({ instrument, frets, keys, isRight, answers, answerLabel, given, play, say, label })` (O37, O38): una pregunta de
  juego que se responde tocando, para `answerOn` del cuestionario de `@saul-music/lo-kit`. Cuenta el primer toque, lo hace
  sonar y, al responder, marca los lugares correctos y el error con su nombre. `IN_YOUR` trae «En tu guitarra», «En tu
  teclado» y «En tu bajo», y `placeSuffix(lugar)` el « (5ª cuerda, traste 3)» del mensaje.
- `drawFretboard({ orientation, tuning, frets, highlight, marks, targets, onPick, roving })`: el mástil en SVG, con un tramo
  de trastes. Con `roving`, un solo lugar entra en el orden de tabulación y las flechas recorren el mástil.
- `theory.js`: qué nota hay en cada lugar (`positionsOf`, `keysOf`, `reachable`), sin DOM ni audio.

Estilos en `@saul-music/instruments/style.css`. Licencia CC BY 4.0, con crédito a Acordia.
