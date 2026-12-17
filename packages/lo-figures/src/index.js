// @saul-music/lo-figures: las figuras que se pueden poner en una diapositiva (teclado, mástil, diagramas de acorde, compases, nombres,
// tablas…). Dibuja la figura de un dato; no trae lecciones ni contenido: el texto y los datos los pone quien integra el paquete.
export { convertChord, figureNode } from "./figures.js";
import { buildBars } from "./bars.js";
import { isPlayable } from "./song.js";

export { barsFigure, beatStates, buildBars, scheduleOf } from "./bars.js";
export { barSeconds, chordMidis, chordShape, expandBars, isPlayable, parseChord, songFigure } from "./song.js";
export { preparingLabel, READY_TIMEOUT_MS, waitReady } from "./ready.js";

/** Los tipos de figura que sabe dibujar `figureNode`. */
export const FIGURE_TYPES = ["keyboard", "notes", "table", "chords", "keychords", "basschords", "instrument", "try", "song", "progression", "cycle", "bars", "names", "stack"];

/** Las figuras de una figura: una sola, o las de una `stack` (recursivo). */
export const flatFigures = (f) => (f ? (f.type === "stack" ? f.items.flatMap(flatFigures) : [f]) : []);

/**
 * Comprueba la forma de una figura sin dibujarla. Devuelve la lista de problemas (vacía si está bien), cada uno con su texto.
 * Sirve para las pruebas de quien escribe lecciones.
 */
export function figureProblems(figure) {
  const out = [];
  for (const f of flatFigures(figure)) {
    if (!FIGURE_TYPES.includes(f.type)) { out.push(`tipo desconocido: ${f.type}`); continue; }
    if (f.type === "keyboard") {
      if (!(f.from < f.to)) out.push("keyboard: `from` debe ser menor que `to`");
      for (const m of f.marks ?? []) if (m.midi < f.from || m.midi > f.to) out.push(`keyboard: la marca ${m.midi} cae fuera del teclado`);
    }
    if (f.type === "chords") {
      for (const it of f.items) {
        if (!it.name) out.push("chords: un acorde sin nombre");
        if (it.shape?.f?.length !== 6 || it.shape?.d?.length !== 6) out.push(`chords: ${it.name} no tiene 6 cuerdas`);
      }
    }
    if (f.type === "table") for (const row of f.rows) if (row.length !== f.head.length) out.push("table: una fila no tiene tantas celdas como el encabezado");
    if (f.type === "names") for (const it of f.items) if (!it.name) out.push("names: un nombre vacío");
    if (f.type === "bars") {
      let bars;
      try { bars = buildBars(f.bars, f.meter ?? 4); } catch (e) { out.push(`bars: ${e.message}`); continue; }
      for (const b of bars) if (b.slots.reduce((n, x) => n + x.beats, 0) !== b.meter) out.push("bars: un compás no suma su clave de tiempo");
      if (f.captions && f.captions.length !== bars.length) out.push("bars: hay una leyenda por compás");
      if (f.play) for (const b of bars) for (const x of b.slots) if (x.kind === "chord" && !isPlayable(x.chord)) out.push(`bars: ${x.chord} no se puede tocar`);
    }
  }
  return out;
}
