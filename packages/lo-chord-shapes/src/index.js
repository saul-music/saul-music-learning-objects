// OA «Manos de acorde»: formas de guitarra de acordes mayores, menores y de séptima; con el instrumento (O30), las teclas
// del acorde en el teclado o su arpegio en el bajo.
import { chordLabel, drawBassBox, drawKeyboard, el, forInstrument, instrumentId, mountChoiceQuiz, svg } from "@saul-music/lo-kit";
import { chordFigure, makeQuestion, shapeMidis, stringNumber, symbolOf, TUNING } from "./theory.js";

export * from "./theory.js";

const X0 = 26; // primera cuerda (6ª) en x
const GAP = 18; // separación entre cuerdas
const Y0 = 40; // cejuela
const FRET_H = 24;
const ROWS = 5;

/**
 * Diagrama de acorde vertical: cuerdas de la 6ª (izquierda) a la 1ª, trastes hacia abajo.
 * @param {{f: number[], d: number[], b: number[]}} shape
 * @param {{mark?: number, label?: string}} [o]  mark: índice de cuerda a destacar (0 = 6ª)
 */
export function drawChordBox(shape, { mark = -1, label } = {}) {
  const played = shape.f.filter((f) => f > 0);
  const max = Math.max(0, ...played);
  const base = max > ROWS ? Math.min(...played) : 1; // traste de la primera fila
  const root = svg("svg", { viewBox: `0 0 ${X0 * 2 + GAP * 5} ${Y0 + FRET_H * ROWS + 20}`, class: "lo-cs__box", role: "img", "aria-label": label ?? "Diagrama de acorde" });
  const xOf = (i) => X0 + i * GAP;
  const yOf = (fret) => Y0 + (fret - base + 0.5) * FRET_H;

  for (let r = 0; r <= ROWS; r++) {
    root.append(svg("line", { x1: xOf(0), y1: Y0 + r * FRET_H, x2: xOf(5), y2: Y0 + r * FRET_H, class: r === 0 && base === 1 ? "nut" : "fret" }));
  }
  for (let i = 0; i < 6; i++) {
    root.append(svg("line", { x1: xOf(i), y1: Y0, x2: xOf(i), y2: Y0 + ROWS * FRET_H, class: i === mark ? "string is-mark" : "string" }));
    const f = shape.f[i];
    if (f <= 0) root.append(svg("text", { x: xOf(i), y: Y0 - 10, class: f < 0 ? "muted" : "open" }, f < 0 ? "×" : "○"));
  }
  if (base > 1) root.append(svg("text", { x: X0 - 14, y: yOf(base) + 5, class: "base" }, `${base}`));
  for (const b of shape.b) {
    const strings = shape.f.map((f, i) => (f === b ? i : -1)).filter((i) => i >= 0);
    if (strings.length < 2) continue;
    root.append(svg("rect", { x: xOf(strings[0]) - 8, y: yOf(b) - 8, width: xOf(strings.at(-1)) - xOf(strings[0]) + 16, height: 16, rx: 8, class: "barre" }));
  }
  shape.f.forEach((f, i) => {
    if (f <= 0) return;
    const inBarre = shape.b.includes(f) && shape.f.filter((x) => x === f).length > 1 && shape.d[i] === shape.d[shape.f.indexOf(f)];
    if (!inBarre) root.append(svg("circle", { cx: xOf(i), cy: yOf(f), r: 7.5, class: i === mark ? "dot is-mark" : "dot" }));
    if (shape.d[i] && !inBarre) root.append(svg("text", { x: xOf(i), y: yOf(f) + 4, class: "finger" }, String(shape.d[i])));
  });
  if (mark >= 0) {
    root.append(svg("text", { x: xOf(mark), y: Y0 + ROWS * FRET_H + 16, class: "mark-label" }, `${stringNumber(mark)}ª`));
  }
  return root;
}

const strum = (sampler, shape, delay = 0) => sampler?.chord(shapeMidis(shape), { delay, strum: 0.045 });

/** Cómo suena un acorde en cada instrumento: rasgueado (guitarra), junto (teclado) o nota por nota (bajo). */
function sound(sampler, c, delay = 0) {
  if (!sampler) return;
  if (c.dots) sampler.sequence(c.dots.map((d) => d.midi), { delay, gap: 0.3 });
  else if (c.keys) sampler.chord(c.keys, { delay });
  else strum(sampler, c.shape, delay);
}

/** La figura de un acorde: diagrama de guitarra, teclas o arpegio del bajo. `mark` destaca una cuerda, tecla o punto. */
function figureNode(c, { mark = null, label } = {}) {
  if (c.keys) {
    return drawKeyboard({
      from: 48, to: 71, label,
      marks: c.keys.map((m) => (mark == null ? { midi: m, kind: "source" } : { midi: m, kind: m === mark ? "source" : "hint", label: m === mark ? "?" : undefined })),
    });
  }
  if (c.dots) return drawBassBox({ dots: c.dots, mark, label });
  return drawChordBox(c.shape, { mark: mark ?? -1, label });
}

const WORDS = {
  guitar: { look: "Mira la forma", pick: "¿Cuál es su forma?", hear: "▶ Oír el acorde", figure: "Forma" },
  keyboard: { look: "Mira las teclas", pick: "¿Cuáles son sus teclas?", hear: "▶ Oír el acorde", figure: "Teclas" },
  bass: { look: "Mira el arpegio", pick: "¿Cuál es su arpegio?", hear: "▶ Oír el arpegio", figure: "Arpegio" },
};

function toQuiz(t) {
  const w = WORDS[t.instrument] ?? WORDS.guitar;
  const play = (s) => sound(s, t);
  const base = { correct: t.correct, explain: t.explain, recap: t.explain, onAnswer: play, replay: { label: w.hear, play } };
  if (t.type === "nameShape") {
    return {
      ...base,
      choices: t.choices,
      choiceKind: "chord",
      eyebrow: w.look,
      ask: "¿Qué acorde es?",
      visual: () => el("div", { class: `lo-cs__single${t.keys ? " lo-cs__single--keys" : ""}` }, figureNode(t, { label: `${w.figure} del acorde` })),
    };
  }
  if (t.type === "pickShape") {
    return {
      ...base,
      choices: t.choices.map((c) => ({ text: c.symbol, figure: true, node: () => el("div", { class: `lo-cs__option${c.keys ? " lo-cs__option--keys" : ""}` }, figureNode(c, { label: `${w.figure} de un acorde` })) })),
      eyebrow: "Busca el acorde",
      big: t.symbol,
      bigKind: "chord",
      ask: w.pick,
      visual: undefined,
    };
  }
  if (t.keys) {
    return {
      ...base,
      choices: t.choices,
      choiceKind: "note",
      eyebrow: `En este acorde de ${t.symbol}`,
      ask: "¿Qué nota es la tecla marcada?",
      visual: () => el("div", { class: "lo-cs__single lo-cs__single--keys" }, figureNode(t, { mark: t.markMidi, label: `Teclas de ${t.symbol} con una tecla marcada` })),
      onAnswer: (s) => { s?.play(t.markMidi); sound(s, t, 0.9); },
    };
  }
  if (t.dots) {
    const midi = t.dots.find((d) => d.string === t.mark.string && d.fret === t.mark.fret).midi;
    return {
      ...base,
      choices: t.choices,
      choiceKind: "note",
      eyebrow: `En este arpegio de ${t.symbol}`,
      ask: ["¿Qué nota suena en la ", el("strong", {}, `${t.string}ª cuerda`), `, traste ${t.fret}?`],
      visual: () => el("div", { class: "lo-cs__single" }, figureNode(t, { mark: t.mark, label: `Arpegio de ${t.symbol} con la ${t.string}ª cuerda, traste ${t.fret}, destacada` })),
      onAnswer: (s) => { s?.play(midi); sound(s, t, 0.9); },
    };
  }
  return {
    ...base,
    choices: t.choices,
    choiceKind: "note",
    eyebrow: `En esta forma de ${t.symbol}`,
    ask: ["¿Qué nota suena en la ", el("strong", {}, `${t.string}ª cuerda`), "?"],
    visual: () => el("div", { class: "lo-cs__single" }, drawChordBox(t.shape, { mark: t.stringIdx, label: `Forma de ${t.symbol} con la ${t.string}ª cuerda destacada` })),
    onAnswer: (s) => { s?.play(TUNING[t.stringIdx] + t.fret); strum(s, t.shape, 0.9); },
  };
}

/** El ejemplo de la intro: un acorde, su menor y su séptima, en el instrumento elegido. */
const DEMOS = {
  guitar: { root: "E", caption: "E, Em y E7: un dedo cambia el color. En Em se levanta el dedo de la 3ª cuerda (G# baja a G); en E7 se suelta la 4ª cuerda (suena D, la 7ª). Toca cada uno." },
  keyboard: { root: "C", caption: "C, Cm y C7: una tecla cambia el color. En Cm la 3ª baja medio tono (E a Eb); en C7 se suma la 7ª (Bb). Toca cada uno." },
  bass: { root: "G", caption: "G, Gm y G7 con la raíz en la 4ª cuerda: en Gm la 3ª baja un traste (B a Bb); en G7 la octava baja dos trastes y se vuelve la 7ª (F). Toca cada uno." },
};

export function mount(container, { sampler, sfx, metadata, cover, next, instrument }) {
  const inst = instrumentId(instrument);
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst),
    sampler,
    sfx,
    cover,
    next,
    className: `lo-chord-shapes lo-chord-shapes--${inst}`,
    makeQuestion: (rng) => toQuiz(makeQuestion(rng, inst)),
    demo: ({ sampler: s }) => {
      const { root, caption } = DEMOS[inst];
      const node = el("div", { class: `lo-cs__demo${inst === "keyboard" ? " lo-cs__demo--keys" : ""}` },
        ["major", "minor", "7"].map((q, i) => {
          const c = { ...chordFigure(root, q, inst), symbol: symbolOf(root, q) };
          return el("button", { class: "lo-cs__demo-item lo-listen", style: `--i:${i}`, onclick: () => sound(s, c) },
            figureNode(c, { label: c.symbol }), chordLabel(c.symbol));
        }));
      return { node, caption };
    },
  });
}
