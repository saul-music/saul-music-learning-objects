// El bajo de cuatro cuerdas (O30): afinación, patrones de arpegio movibles y su diagrama. Cuerdas numeradas como en la
// guitarra: 1 = la más aguda (G), 4 = la más grave (E).
import { svg } from "./dom.js";

/** Afinación estándar, por número de cuerda. Valores MIDI: E1 A1 D2 G2. */
export const BASS_TUNING = { 4: 28, 3: 33, 2: 38, 1: 43 };
export const BASS_STRINGS = [4, 3, 2, 1];

/**
 * Patrones de arpegio con la raíz en la cuerda `s` y el traste `f`: [cuerdas hacia lo agudo, trastes, grado].
 * La 3ª va siempre en la cuerda vecina: de mayor a menor baja un traste en esa misma cuerda, como en la guitarra.
 */
export const BASS_PATTERNS = {
  major: [[0, 0, "1"], [1, -1, "3"], [1, 2, "5"], [2, 2, "8"]],
  minor: [[0, 0, "1"], [1, -2, "b3"], [1, 2, "5"], [2, 2, "8"]],
  7: [[0, 0, "1"], [1, -1, "3"], [1, 2, "5"], [2, 0, "b7"]],
};

/** Los puntos de un patrón: [{ string, fret, degree, midi, root }]. */
export function bassPattern(rootString, fret, quality) {
  return BASS_PATTERNS[quality].map(([ds, df, degree]) => {
    const string = rootString - ds;
    return { string, fret: fret + df, degree, midi: BASS_TUNING[string] + fret + df, root: degree === "1" || degree === "8" };
  });
}

/**
 * Un arpegio cualquiera en el mástil (para las figuras de las diapositivas): `midis` en posición cerrada, con la nota más
 * grave primero. Esa nota va en la cuerda 4 o la 3 entre los trastes 2 y 9; las demás, en la cuerda más cercana sin pasar
 * de una caja de seis trastes. Una nota que no cabe se omite.
 */
export function bassArpeggio(midis) {
  if (!midis.length) return [];
  const pc = ((midis[0] % 12) + 12) % 12;
  const start = [4, 3].map((s) => ({ s, f: ((pc - BASS_TUNING[s] % 12) + 12) % 12 })).map(({ s, f }) => ({ s, f: f < 2 ? f + 12 : f })).filter(({ f }) => f <= 9)[0];
  const rootMidi = BASS_TUNING[start.s] + start.f;
  const dots = [{ string: start.s, fret: start.f, midi: rootMidi, root: true }];
  let lastString = start.s;
  for (const m of midis.slice(1)) {
    const midi = rootMidi + (m - midis[0]);
    const options = BASS_STRINGS.filter((s) => s <= lastString)
      .map((s) => ({ s, f: midi - BASS_TUNING[s] }))
      .filter(({ f }) => f >= start.f - 2 && f <= start.f + 3);
    if (!options.length) continue;
    const best = options.reduce((a, b) => (Math.abs(b.f - start.f) < Math.abs(a.f - start.f) ? b : a));
    dots.push({ string: best.s, fret: best.f, midi, root: midi % 12 === rootMidi % 12 });
    lastString = best.s;
  }
  return dots;
}

const X0 = 26; // cuerda 4 en x
const GAP = 26;
const Y0 = 40; // cejuela
const FRET_H = 24;

/**
 * Diagrama vertical del bajo: cuerdas de la 4ª (izquierda) a la 1ª, trastes hacia abajo. La raíz va en color de acento.
 * @param {{ dots: {string: number, fret: number, root?: boolean, degree?: string, label?: string}[], mark?: {string: number, fret: number}, labels?: boolean, label?: string }} o
 *   labels: escribe el grado (o `label`) dentro de cada punto
 */
export function drawBassBox({ dots, mark = null, labels = false, label = "Diagrama del bajo" }) {
  const fretted = dots.map((d) => d.fret).filter((f) => f > 0);
  const max = Math.max(1, ...fretted);
  const base = max > 5 ? Math.min(...fretted) : 1;
  const rows = Math.max(5, max - base + 1);
  const xOf = (s) => X0 + (4 - s) * GAP;
  const yOf = (fret) => Y0 + (fret - base + 0.5) * FRET_H;
  const root = svg("svg", { viewBox: `0 0 ${X0 * 2 + GAP * 3} ${Y0 + FRET_H * rows + 22}`, class: "lo-bass-box", role: "img", "aria-label": label });
  for (let r = 0; r <= rows; r++) {
    root.append(svg("line", { x1: xOf(4), y1: Y0 + r * FRET_H, x2: xOf(1), y2: Y0 + r * FRET_H, class: r === 0 && base === 1 ? "nut" : "fret" }));
  }
  for (const s of BASS_STRINGS) {
    root.append(svg("line", { x1: xOf(s), y1: Y0, x2: xOf(s), y2: Y0 + rows * FRET_H, class: "string", "stroke-width": 1.4 + s * 0.5 }));
  }
  if (base > 1) root.append(svg("text", { x: X0 - 15, y: yOf(base) + 5, class: "base" }, `${base}`));
  for (const d of dots) {
    const isMark = mark && mark.string === d.string && mark.fret === d.fret;
    const cls = `dot${d.root ? " is-root" : ""}${isMark ? " is-mark" : ""}`;
    const y = d.fret === 0 ? Y0 - 12 : yOf(d.fret);
    root.append(svg("circle", { cx: xOf(d.string), cy: y, r: d.fret === 0 ? 7 : 9.5, class: d.fret === 0 ? `${cls} is-open` : cls }));
    const text = d.label ?? (labels ? d.degree : null);
    if (text && d.fret > 0) root.append(svg("text", { x: xOf(d.string), y: y + 4, class: "finger" }, text));
  }
  if (mark) root.append(svg("text", { x: xOf(mark.string), y: Y0 + rows * FRET_H + 17, class: "mark-label" }, `${mark.string}ª`));
  return root;
}
