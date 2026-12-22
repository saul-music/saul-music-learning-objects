// OA «Lee los compases»: cómo se lee la grilla de acordes de un tema (para quien toca, no para quien escribe).
import { chordLabel, el, forInstrument, instrumentId, kindOf, mountChoiceQuiz, svg } from "@saul-music/lo-kit";
import { chordMidis, COLUMNS, dictationFeedback, hits, judgeDictation, makeBar, makeQuestion, MARK_WORD, MARKS } from "./theory.js";

export * from "./theory.js";
// Para dibujar compases fuera del juego (las lecciones de Aprende los usan en sus figuras).
export { barNode, restIcon, tieArc };

const BEAT = 0.6;

const restIcon = () => {
  const s = svg("svg", { viewBox: "0 0 24 28", width: 14, height: 22, fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  s.append(svg("path", { d: "M9 2l7 7-6 6 6 6c-4-1-6 1-5 5" }));
  return el("span", { class: "lo-rb__rest", role: "img", "aria-label": "silencio" }, s);
};
const tieArc = () => {
  const s = svg("svg", { class: "lo-rb__arc", viewBox: "0 0 24 10", width: 22, height: 10, fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "aria-hidden": "true" });
  s.append(svg("path", { d: "M2 2c4 8 16 8 20 0" }));
  return s;
};

/** Un compás como lo dibuja el sitio: acordes por partes, ligado solo con su arco, silencio con ícono, repetición en gris. */
function barNode(bar, { marked = false, clef = false } = {}) {
  const split = bar.slots.length > 1;
  const parts = bar.slots.map((s) => {
    const body = s.kind === "chord" ? chordLabel(s.chord) : s.kind === "rest" ? restIcon() : el("span", { class: "lo-rb__tie", role: "img", "aria-label": "ligado" }, tieArc());
    return el("span", { class: `lo-rb__part${s.kind === "tie" ? " is-tie" : ""}`, style: `flex:${s.beats}` }, body);
  });
  return el("div", { class: `lo-rb__bar${split ? " is-split" : ""}${bar.repeat ? " is-repeat" : ""}${marked ? " is-marked" : ""}${clef ? " has-clef" : ""}`, ...(marked ? { "data-marked": "1" } : {}) },
    clef ? el("span", { class: "lo-rb__clef", "aria-label": `Compás de ${bar.meter}/4` }, el("b", {}, String(bar.meter)), el("b", {}, "4")) : "",
    parts);
}

const grid = (bars, { marked = -1, title = "", times = 1, clef = false } = {}) =>
  el("div", { class: "lo-rb" },
    title ? el("p", { class: "lo-rb__title" }, title, times > 1 ? el("span", { class: "lo-rb__times" }, `× ${times}`) : "") : "",
    el("div", { class: "lo-rb__grid", style: `--cols:${COLUMNS}` }, bars.map((b, i) => barNode(b, { marked: i === marked, clef: clef && i === 0 }))));

/**
 * Suena el compás con el clic en cada tiempo (acento en el 1). `countIn`: antes, un compás solo de clic. `reps`: cuántas veces
 * suena el compás. Cada golpe de acorde se sostiene lo que dura y se corta: así un silencio se oye como silencio.
 */
function playBar(bar, { reps = 2, countIn = false, offset = 0 } = {}) {
  return (s) => {
    if (!s) return;
    const n = bar.meter;
    const lead = 0.15 + offset * BEAT;
    const start = countIn ? n : 0;
    if (countIn) for (let i = 0; i < n; i++) s.click({ delay: lead + i * BEAT, accent: i === 0 });
    for (let rep = 0; rep < reps; rep++) {
      for (let i = 0; i < n; i++) s.click({ delay: lead + (start + rep * n + i) * BEAT, accent: i === 0 });
      for (const h of hits(bar)) {
        s.chord(chordMidis(h.chord), { delay: lead + (start + rep * n + h.at) * BEAT, strum: 0.02, duration: h.beats * BEAT * 0.97, sustain: true });
      }
    }
  };
}
/** Varios compases seguidos; si uno empieza con un arco, el acorde del anterior sigue sonando por encima de la barra. */
const playBars = (bars) => (s) => {
  if (!s) return;
  let at = 0;
  const lead = 0.15;
  const ev = [];
  bars.forEach((bar) => {
    for (let i = 0; i < bar.meter; i++) s.click({ delay: lead + (at + i) * BEAT, accent: i === 0 });
    let carry = 0;
    for (const sl of bar.slots) { if (sl.kind !== "tie") break; carry += sl.beats; }
    if (carry && ev.length) ev.at(-1).beats += carry;
    for (const h of hits(bar)) ev.push({ at: at + h.at, chord: h.chord, beats: h.beats });
    at += bar.meter;
  });
  for (const h of ev) s.chord(chordMidis(h.chord), { delay: lead + h.at * BEAT, strum: 0.02, duration: h.beats * BEAT * 0.97, sustain: true });
};

const DICT_ICON = { hit: () => el("span", { class: "lo-rb__note", "aria-hidden": "true" }, "♪"), tie: () => tieArc(), rest: () => restIcon() };

/** «Dicta el compás»: suena un compás y se marca, casilla por casilla, golpe, sigue o silencio. */
function dictateQuiz(t) {
  const n = t.bar.slots.length;
  return {
    eyebrow: "Dicta el compás",
    big: "♪",
    ask: `Escucha el compás y marca qué pasa en cada ${t.bar.slots[0].beats === 2 ? "mitad" : "tiempo"}`,
    explain: t.explain,
    recap: t.explain,
    replay: { label: "▶ Oír otra vez", play: playBar(t.bar, { reps: 1, countIn: true }) },
    onShow: playBar(t.bar, { reps: 1, countIn: true }),
    onAnswer: (s) => playBar(t.bar, { reps: 1 })(s),
    answerOn: ({ answer, answered }) => {
      const box = el("div", { class: "lo-rb__dict" });
      const marks = (t.marks ??= Array(n).fill(null)); // la vista se vuelve a armar al responder: lo marcado se guarda en la pregunta
      const draw = () => {
        const real = answered ? el("div", { class: "lo-rb" }, el("div", { class: "lo-rb__grid lo-rb__grid--one lo-rb__grid--wide" }, barNode(t.bar, { clef: true }))) : "";
        const cols = t.bar.slots.map((slot, i) => {
          const wrong = answered && marks[i] !== t.solution[i];
          const choices = el("div", { class: "lo-rb__cell-opts" }, MARKS.map((m) => {
            const on = marks[i] === m;
            return el("button", {
              type: "button", class: `lo-rb__opt${on ? " is-on" : ""}${answered && on ? (wrong ? " is-bad" : " is-ok") : ""}${answered && !on && t.solution[i] === m ? " is-right" : ""}`,
              "aria-pressed": String(on), "aria-label": `${slot.beats === 2 ? (i === 0 ? "Primera mitad" : "Segunda mitad") : `Tiempo ${i + 1}`}: ${MARK_WORD[m]}`,
              ...(answered ? { disabled: "disabled" } : { onclick: () => { marks[i] = m; draw(); } }),
            }, DICT_ICON[m](), el("span", {}, MARK_WORD[m]));
          }));
          const label = slot.beats === 2 ? (i === 0 ? "1 – 2" : "3 – 4") : String(i + 1);
          return el("div", { class: "lo-rb__cell", style: `flex:${slot.beats}` }, el("b", { class: "lo-rb__beat" }, label), choices);
        });
        const done = marks.every(Boolean);
        const check = answered ? "" : el("button", { type: "button", class: "lo-rb__check", disabled: done ? undefined : "disabled", onclick: () => {
          const r = judgeDictation(t, marks);
          answer(r.ok, { text: r.ok ? `¡Bien dictado! ${t.explain}` : dictationFeedback(t, r.wrong) });
        } }, done ? "Comprobar" : `Faltan ${marks.filter((m) => !m).length}`);
        box.replaceChildren(el("div", { class: "lo-rb__cells" }, cols), check, real);
      };
      draw();
      return box;
    },
  };
}

function toQuiz(t) {
  if (t.type === "dictate") return dictateQuiz(t);
  const base = { choices: t.choices, correct: t.correct, explain: t.explain, recap: t.explain };
  if (t.type === "split") {
    return { ...base, eyebrow: `Compás de ${t.bar.meter}/4`, big: t.chord, bigKind: "chord", ask: `¿Cuántos tiempos dura ${t.chord}?`, choiceKind: "number",
      visual: () => el("div", { class: "lo-rb" }, el("div", { class: "lo-rb__grid lo-rb__grid--one" }, barNode(t.bar, { clef: true })), el("p", { class: "lo-rb__hint" }, "Cuenta: la casilla más ancha dura más tiempos.")) };
  }
  if (t.type === "order") {
    return { ...base, eyebrow: "Orden de lectura", big: "?", ask: "¿Qué número de compás es la casilla marcada?", choiceKind: "number",
      visual: () => grid(t.bars, { marked: t.marked, title: "Estrofa" }) };
  }
  if (t.type === "next") {
    return { ...base, eyebrow: "Orden de lectura", big: "→", ask: "Termina el último compás de la primera fila. ¿Qué acorde suena después?", choiceKind: "chord",
      visual: () => grid(t.bars, { marked: t.marked, title: "Estrofa" }) };
  }
  if (t.type === "symbol") {
    return { ...base, eyebrow: "Símbolos de la grilla", big: "?", ask: "¿Qué pasa en la casilla marcada?", choiceKind: "text",
      replay: { label: "▶ Oír los dos compases", play: playBars(t.bars) }, onAnswer: playBars(t.bars),
      visual: () => el("div", { class: "lo-rb" }, el("div", { class: "lo-rb__grid lo-rb__grid--two" }, barNode(t.bars[0]), barNode(t.bars[1], { marked: true }))) };
  }
  if (t.type === "section") {
    return { ...base, eyebrow: "Sección repetida", big: `× ${t.times}`, ask: `«${t.title} × ${t.times}»: ¿cuántos compases suenan en total?`, choiceKind: "number",
      visual: () => grid(t.bars, { title: t.title, times: t.times }) };
  }
  if (t.type === "meter") {
    return { ...base, eyebrow: "Clave de tiempo", big: "?", ask: "¿Cuántos tiempos tiene este compás?", choiceKind: "number",
      visual: () => el("div", { class: "lo-rb" }, el("div", { class: "lo-rb__grid lo-rb__grid--one" }, barNode(t.bar, { clef: true }))) };
  }
  const bars = t.bars;
  const replay = { label: "▶ Oír el compás", play: playBar(bars[t.correct]) };
  return {
    ...base, eyebrow: "De oído", big: `${t.section} × 2`, ask: "Escucha el compás: como dice el × 2, suena dos veces. ¿Cuál de estas casillas es?",
    choices: bars.map((b, i) => ({ text: `Casilla ${i + 1}`, figure: true, node: () => barNode(b) })),
    onShow: replay.play, replay,
  };
}

export function mount(container, { sampler, sfx, metadata, cover, next, instrument }) {
  const inst = instrumentId(instrument);
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst), sampler, sfx, cover, next, className: `lo-readbars lo-readbars--${inst}`,
    makeQuestion: (rng, round) => {
      const t = makeQuestion(rng, inst, round);
      return kindOf(t, toQuiz(t));
    },
    demo: ({ sampler: s }) => {
      const bars = [makeBar(["C"]), makeBar(["_"]), makeBar([["G", 2], "Am"]), makeBar(["F", "."])];
      return {
        node: grid(bars, { title: "Estrofa", times: 2, clef: true }),
        caption: "Una casilla es un compás de 4 tiempos. Un acorde solo lo ocupa todo; el arco liga con el anterior; en la tercera, G ocupa el doble de ancho que Am; el ícono es un silencio. Y el × 2 repite toda la sección.",
        onReplay: () => playBar(makeBar([["G", 2], "Am"]))(s),
        replayLabel: "▶ Oír un compás",
      };
    },
  });
}
