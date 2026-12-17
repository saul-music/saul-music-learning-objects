// Mástil de guitarra (6 cuerdas) o de bajo (4) en SVG, con un tramo de trastes (O35). Viene de «Eco en el mástil»
// (lo-fretboard-notes), que ahora dibuja con esto: con el tramo completo (0 a 12) el dibujo es el mismo de antes.
//
// Dos orientaciones con la misma lógica: «along» recorre el mástil (trastes) y «across» lo cruza (cuerdas).
// Horizontal: cuerda 1 arriba, como una tablatura. Vertical: la cuerda más grave a la izquierda, como un diagrama de acorde;
// sirve en pantallas angostas para un tramo largo. El bajo tiene 4 cuerdas, más separadas y más gruesas.
import { svg } from "@saul-music/lo-kit";
import { GUITAR_TUNING, midiAt, stringsOf } from "./theory.js";

export const MAX_FRET = 12;

// Medidas del tramo completo (unidades del viewBox). Un tramo más corto conserva el ancho de cada traste.
const LAYOUTS = {
  6: {
    horizontal: { width: 1000, height: 262, nut: 90, end: 980, open: 55, first: 30, gap: 36 },
    // Vertical: trastes de 44 unidades, como la distancia entre cuerdas (cada lugar, un cuadrado), para que el tramo largo
    // quepa en la pantalla del teléfono (C88).
    vertical: { width: 330, height: 633, nut: 90, end: 618, open: 58, first: 70, gap: 44 },
  },
  4: {
    horizontal: { width: 1000, height: 206, nut: 90, end: 980, open: 55, first: 30, gap: 40 },
    vertical: { width: 300, height: 760, nut: 90, end: 745, open: 58, first: 80, gap: 52 },
  },
};

export const ordinal = (n) => `${n}ª`;
export const stringCount = (tuning) => Object.keys(tuning).length;

/**
 * Geometría de un mástil: dónde cae cada traste y cada cuerda.
 * @param {"horizontal"|"vertical"} orientation
 * @param {4|6} [n] cuerdas
 * @param {[number, number]} [frets] tramo: desde (0 = con las cuerdas al aire y la cejuela) hasta, incluidos
 */
export function geometry(orientation, n = 6, frets = [0, MAX_FRET]) {
  const L = LAYOUTS[n][orientation];
  const v = orientation === "vertical";
  const [from, to] = frets;
  const fretW = (L.end - L.nut) / MAX_FRET;
  const base = from === 0 ? 0 : from - 1; // la primera línea: la cejuela (desde el 0) o el traste anterior al tramo
  const end = L.nut + (to - base) * fretW; // donde terminan las cuerdas
  const size = v ? { width: L.width, height: end + (L.height - L.end) } : { width: end + (L.width - L.end), height: L.height };
  const across = (s) => L.first + (v ? n - s : s - 1) * L.gap;
  const along = (f) => (f === 0 ? L.open : L.nut + (f - base - 0.5) * fretW);
  const pt = (a, c) => (v ? { x: c, y: a } : { x: a, y: c });
  return { L, v, fretW, across, along, pt, n, from, to, base, end, size };
}

/**
 * Dibuja el mástil.
 * @param {object} o
 * @param {"horizontal"|"vertical"} o.orientation
 * @param {Record<number, number>} [o.tuning]  MIDI de cada cuerda al aire (guitarra por defecto)
 * @param {[number, number]} [o.frets]  tramo de trastes (0 a 12 por defecto)
 * @param {number} [o.highlight]  cuerda destacada
 * @param {{kind: string, string: number, fret: number, label: string}[]} [o.marks]  círculos con texto; `source` late
 * @param {{string: number, fret: number}[]} [o.targets]  lugares que se pueden tocar; al tocar uno, `onPick({ string, fret, midi })`
 * @param {(pos: {string: number, fret: number, midi: number}) => void} [o.onPick]
 * @param {(pos: {string: number, fret: number}) => string} [o.targetLabel]  nombre accesible de cada lugar
 * @param {boolean} [o.roving]  un solo lugar en el orden de tabulación; las flechas se mueven por el mástil
 * @param {{string: number, fret: number}} [o.focus]  con `roving`, el lugar que queda en el orden de tabulación
 * @param {string} [o.label]  nombre accesible del mástil
 * @param {{fret: number, from: number, to: number}[]} [o.barres]  cejillas: el índice aprieta las cuerdas `from` a `to` en un
 *   traste (O43); se dibujan debajo de las marcas
 */
export function drawFretboard({ orientation, tuning = GUITAR_TUNING, frets = [0, MAX_FRET], highlight, marks = [], targets = [], onPick, targetLabel, roving = false, focus, label, barres = [] } = {}) {
  const n = stringCount(tuning);
  const g = geometry(orientation, n, frets);
  const { L, v, fretW, across, along, pt, from, to, base } = g;
  const root = svg("svg", {
    viewBox: `0 0 ${g.size.width} ${g.size.height}`,
    class: `lo-board lo-board--${orientation}${n === 4 ? " lo-board--bass" : ""}`,
    role: "group",
    "aria-label": label ?? `Mástil ${n === 4 ? "del bajo" : "de la guitarra"}, trastes ${from} a ${to}`,
  });
  const circle = (a, c, attrs) => { const p = pt(a, c); return svg("circle", { cx: p.x, cy: p.y, ...attrs }); };
  const text = (a, c, attrs, t) => { const p = pt(a, c); return svg("text", { x: p.x, y: p.y + 5, ...attrs }, t); };
  const line = (a1, c1, a2, c2, attrs) => {
    const p = pt(a1, c1), q = pt(a2, c2);
    return svg("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, ...attrs });
  };
  const mid = (s1, s2) => (across(s1) + across(s2)) / 2;
  const edgeA = Math.min(across(1), across(n));
  const edgeB = Math.max(across(1), across(n));
  const half = n / 2; // las marcas del mástil van entre las cuerdas centrales; las del traste 12, de a dos
  const shown = (f) => f >= from && f <= to;

  for (const f of [3, 5, 7, 9]) if (shown(f)) root.append(circle(along(f), mid(half, half + 1), { r: 7, class: "inlay" }));
  if (shown(12)) {
    root.append(circle(along(12), mid(half - 1, half), { r: 7, class: "inlay" }));
    root.append(circle(along(12), mid(half + 1, half + 2), { r: 7, class: "inlay" }));
  }
  for (let k = 0; k <= to - base; k++) {
    const a = L.nut + k * fretW;
    root.append(line(a, edgeA, a, edgeB, { class: k === 0 && base === 0 ? "nut" : "fret" }));
    // Número de traste: debajo del mástil (horizontal) o a su izquierda (vertical). Sin cejuela, la primera línea no lo lleva.
    if (base === 0 || k > 0) root.append(text(along(base + k), v ? edgeA - 42 : edgeB + 38, { class: "fret-num" }, String(base + k)));
  }
  for (let s = 1; s <= n; s++) {
    const target = s === highlight;
    root.append(line(L.open - 22, across(s), g.end, across(s), { class: target ? "string string--target" : "string", "stroke-width": n === 4 ? 1.8 + s * 0.7 : 1 + s * 0.45 }));
    // Número de cuerda: a la izquierda (horizontal) o arriba (vertical).
    const tag = v ? text(18, across(s), {}, ordinal(s)) : text(0, across(s), { x: 16 }, ordinal(s));
    tag.setAttribute("class", `string-num${target ? " string-num--target" : ""}${v ? " string-num--top" : ""}`);
    root.append(tag);
  }
  const nameOf = targetLabel ?? ((p) => `Traste ${p.fret} de la ${ordinal(p.string)} cuerda`);
  const hits = [];
  const pick = (p) => onPick?.({ string: p.string, fret: p.fret, midi: midiAt(tuning, p.string, p.fret) });
  targets.forEach((p, i) => {
    const first = focus ? p.string === focus.string && p.fret === focus.fret : i === 0;
    const hit = circle(along(p.fret), across(p.string), { r: v ? 19 : 15, class: "target", tabindex: roving && !first ? -1 : 0, role: "button", "aria-label": nameOf(p) });
    if (roving) {
      hit.setAttribute("data-string", p.string);
      hit.setAttribute("data-fret", p.fret);
    }
    hit.addEventListener("click", () => pick(p));
    hit.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(p); return; }
      if (roving) moveFocus(e, p);
    });
    hits.push(hit);
    root.append(hit);
  });

  /** Flechas: a lo largo del mástil cambian de traste; a lo ancho, de cuerda (la cuerda vecina en pantalla). */
  function moveFocus(e, p) {
    const strings = stringsOf(tuning);
    // En pantalla, la cuerda 1 está arriba (horizontal) y la más grave a la izquierda (vertical).
    const step = v
      ? { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [1, 0], ArrowRight: [-1, 0] }[e.key]
      : { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    const s = strings[strings.indexOf(p.string) + step[0]];
    const next = hits.find((h) => Number(h.getAttribute("data-string")) === s && Number(h.getAttribute("data-fret")) === p.fret + step[1]);
    if (!next) return;
    for (const h of hits) h.setAttribute("tabindex", h === next ? 0 : -1);
    next.focus();
  }

  // Cejilla: una barra a lo ancho del mástil, de la primera a la última cuerda que aprieta (O43).
  for (const b of barres) {
    if (!shown(b.fret)) continue;
    const a = along(b.fret);
    const lo = Math.min(across(b.from), across(b.to)) - 17;
    const hi = Math.max(across(b.from), across(b.to)) + 17;
    root.append(svg("rect", v
      ? { x: lo, y: a - 17, width: hi - lo, height: 34, rx: 17, class: "barre" }
      : { x: a - 17, y: lo, width: 34, height: hi - lo, rx: 17, class: "barre" }));
  }

  for (const m of marks) {
    const grp = svg("g", { class: `mark mark--${m.kind}` });
    // Onda que late alrededor de la nota mostrada, para que el ojo la encuentre.
    if (m.kind === "source") grp.append(circle(along(m.fret), across(m.string), { r: 16, class: "pulse" }));
    grp.append(circle(along(m.fret), across(m.string), { r: 16, class: "dot" }));
    grp.append(text(along(m.fret), across(m.string), {}, m.label));
    root.append(grp);
  }
  return root;
}
