// Teclado de piano en SVG, para mostrar notas, medios tonos e intervalos.
import { svg } from "./dom.js";
import { pretty } from "./notes.js";

const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];
const LETTER = { 0: "C", 2: "D", 4: "E", 5: "F", 7: "G", 9: "A", 11: "B" };
const W = 44; // ancho de tecla blanca (unidades del viewBox)
const H = 170;
const BW = 26;
const BH = 106;

const isWhite = (midi) => WHITE_PCS.includes(((midi % 12) + 12) % 12);

/**
 * @param {object} o
 * @param {number} [o.from]   primera tecla (MIDI, debe ser blanca); por defecto C3
 * @param {number} [o.to]     última tecla (MIDI, blanca); por defecto B4
 * @param {{midi: number, kind: "source"|"answer"|"miss"|"hint", label?: string}[]} [o.marks]  `label` es una nota, otro
 *   texto corto («1ª», «?») o los dos nombres de una tecla negra («C#/Db»)
 * @param {boolean} [o.letters] escribe la letra en cada tecla blanca
 * @param {string} [o.label]  nombre accesible
 * @param {number[]} [o.targets]  teclas que se pueden tocar (juegos); al tocar una se llama a `onPick(midi)`
 * @param {(midi: number) => void} [o.onPick]
 * @param {[number, number]} [o.zone]  tramo destacado (MIDI desde y hasta, incluidos): «la octava donde buscar»
 * @param {(midi: number) => string} [o.keyLabel]  nombre accesible de cada tecla tocable
 */
export function drawKeyboard({ from = 48, to = 71, marks = [], letters = false, label = "Teclado de piano", targets = [], onPick, zone, keyLabel = (m) => `Tecla ${m}` } = {}) {
  const whites = [];
  for (let m = from; m <= to; m++) if (isWhite(m)) whites.push(m);
  const width = whites.length * W;
  const root = svg("svg", { viewBox: `0 0 ${width + 2} ${H + 2}`, class: "lo-keyboard", role: "img", "aria-label": label });
  const xOf = new Map();
  whites.forEach((m, i) => xOf.set(m, 1 + i * W));
  const markOf = new Map(marks.map((k) => [k.midi, k]));
  const inZone = (m) => zone && m >= zone[0] && m <= zone[1];
  const touchable = new Set(onPick ? targets : []);
  /** Clases de una tecla y, si se puede tocar, sus oyentes. */
  const key = (attrs, m, color) => {
    const mark = markOf.get(m);
    const node = svg("rect", { ...attrs, class: `${color}${mark ? ` is-${mark.kind}` : ""}${inZone(m) ? " in-zone" : ""}${touchable.has(m) ? " is-target" : ""}` });
    if (touchable.has(m)) {
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      node.setAttribute("aria-label", keyLabel(m));
      node.addEventListener("click", () => onPick(m));
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(m); }
      });
    }
    return node;
  };

  for (const m of whites) {
    root.append(key({ x: xOf.get(m), y: 1, width: W, height: H, rx: 3 }, m, "white"));
    if (letters) root.append(svg("text", { x: xOf.get(m) + W / 2, y: H - 12, class: "key-letter" }, LETTER[m % 12]));
  }
  const blacks = [];
  for (let m = from; m <= to; m++) {
    if (isWhite(m) || !xOf.has(m - 1)) continue;
    const x = xOf.get(m - 1) + W - BW / 2;
    root.append(key({ x, y: 1, width: BW, height: BH, rx: 2 }, m, "black"));
    blacks.push([m, x]);
  }
  // Marcas con etiqueta: círculo sobre la tecla.
  for (const k of marks) {
    if (!k.label) continue;
    let cx;
    let cy;
    if (isWhite(k.midi)) {
      if (!xOf.has(k.midi)) continue;
      cx = xOf.get(k.midi) + W / 2;
      cy = H - (letters ? 46 : 26);
    } else {
      const b = blacks.find(([m]) => m === k.midi);
      if (!b) continue;
      cx = b[1] + BW / 2;
      cy = BH - 20;
    }
    // Dos nombres de una misma tecla («C#/Db», notas enarmónicas): uno sobre el otro, en un círculo algo mayor (O38).
    const pair = /^([A-G](?:#|b)?)\/([A-G](?:#|b)?)$/.exec(k.label);
    if (pair) {
      root.append(svg("circle", { cx, cy, r: 19, class: `key-mark is-${k.kind}` }));
      const text = svg("text", { x: cx, y: cy - 2, class: `key-mark-text is-${k.kind} is-pair`, "aria-label": `${pair[1]} o ${pair[2]}` });
      text.append(svg("tspan", { x: cx }, pretty(pair[1])), svg("tspan", { x: cx, dy: 13 }, pretty(pair[2])));
      root.append(text);
      continue;
    }
    root.append(svg("circle", { cx, cy, r: 15, class: `key-mark is-${k.kind}` }));
    // Las notas van con ♯/♭ reales en tipografía musical; lo demás («1ª», «?») en la del marcador.
    const isNote = /^[A-G](##|#|bb|b)?$/.test(k.label);
    root.append(svg("text", { x: cx, y: cy + 5, class: `key-mark-text is-${k.kind}${isNote ? "" : " is-step"}` }, isNote ? pretty(k.label) : k.label));
  }
  return root;
}
