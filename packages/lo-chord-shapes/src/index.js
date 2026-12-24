// OA «Manos de acorde» (O43): las formas de los acordes que más usan los temas, en tu instrumento (guitarra, teclado o bajo).
// Tres preguntas mezcladas: armar el acorde tocando, decir qué acorde es una forma y qué nota suena en un lugar marcado.
import { drawInstrument, focusPlace, IN_YOUR, placeSuffix } from "@saul-music/instruments";
import { chordLabel, el, forInstrument, instrumentId, kindOf, mountChoiceQuiz, pretty, svg } from "@saul-music/lo-kit";
import {
  degreeOf, FRETS, formOf, judgeBuild, KEYS, makeQuestion, missingOf, parseChord, shapeMidis, shapeOf, spellerOf, stringNumber,
} from "./theory.js";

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

// ── Sonido ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** El acorde junto: en guitarra, la forma; en el teclado, sus teclas; en el bajo, la forma de guitarra con su raíz en el bajo. */
function playChord(s, t, delay = 0) {
  if (!s) return;
  if (t.instrument === "keyboard") s.chord(t.keys, { delay });
  else s.chord(shapeMidis(shapeOf(t.name)), { delay, strum: 0.045 });
}

/** Nota por nota (cuerda por cuerda, tecla por tecla o el arpegio) y después junto. */
function playForm(s, t, delay = 0) {
  if (!s) return;
  const gap = t.instrument === "guitar" ? 0.22 : 0.32;
  s.sequence(t.midis, { delay, gap });
  playChord(s, t, delay + t.midis.length * gap + 0.35);
}

// ── Dibujo ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const isKeys = (t) => t.instrument === "keyboard";
// En el mástil la marca lleva ♯ y ♭ reales; el teclado ya los pone solo.
const named = (t, name) => (isKeys(t) ? name : pretty(name));
const at = (place, kind, label) => ({ ...place, kind, label });
const wrap = (t, node) => (isKeys(t) ? node : el("div", { class: "lo-ins-tap" }, node));

/** El instrumento de la pregunta con unas marcas (y la cejilla, si se pide). */
function board(t, marks, { onPick, label, barre = false } = {}) {
  return drawInstrument({
    instrument: t.instrument, frets: FRETS[t.instrument], keys: KEYS, marks, onPick, label,
    barres: barre && t.barre ? [t.barre] : [],
  });
}

/** Las notas de la forma con su nombre: en el bajo, la 1ª como origen. */
function namedMarks(t, kind = "answer") {
  const spell = spellerOf(t);
  return t.places.map((p) => at(p, t.instrument === "bass" && p === t.places[0] ? "source" : kind, named(t, spell(p.midi))));
}

const ASK = {
  guitar: "Toca las notas del acorde en el mástil: vale cualquier forma",
  keyboard: "Toca sus tres teclas",
  bass: "Toca su 3ª, su 5ª y su 8ª",
};

/** La ayuda de «Pista»: no viene sola, la pide la persona. En guitarra va con el diagrama de una forma posible. */
function hintSay(t) {
  if (t.instrument === "keyboard") return `Busca ${t.notes.join(", ")}: en cualquier orden.`;
  if (t.instrument === "bass") return `La 1ª, ${t.root}, ya está. Sube por el mástil.`;
  const barre = t.barre ? ` En esta forma, el índice hace cejilla en el traste ${t.barre.fret}.` : "";
  return `${t.name} lleva ${t.notes.join(", ")}: cada una vale en la cuerda y el traste que quieras. Aquí tienes una forma.${barre}`;
}

/**
 * «Arma el acorde»: cada toque suena y queda marcado; una nota que no es del acorde cierra la pregunta y muestra una forma. Se
 * juzga la nota, no el lugar (O60): termina cuando suenan todas las del acorde. La ayuda es el botón «Pista».
 */
function buildQuiz(t, sampler) {
  const spell = spellerOf(t);
  const taps = [];
  let miss = null;
  let hinted = false;
  let say = "Cada nota que toques suena y queda marcada.";
  return {
    eyebrow: "Arma el acorde",
    big: t.name,
    bigKind: "chord",
    ask: ASK[t.instrument],
    explain: t.explain,
    recap: `Arma ${t.name}. ${t.explain}`,
    replay: { label: "▶ Oír el acorde", play: (s) => playChord(s, t) },
    // Completo, la última nota acaba de sonar: la forma entera espera un poco.
    onAnswer: (s, ok) => playForm(s, t, ok ? 0.6 : 0.3),
    answerOn: ({ answer, answered }) => {
      const box = el("div", { class: "lo-cs__build" });
      let viaKeys = false;
      box.addEventListener("keydown", () => { viaKeys = true; }, true);
      box.addEventListener("pointerdown", () => { viaKeys = false; }, true);
      const draw = (focus) => {
        const marks = taps.map((p) => at(p, "answer", named(t, spell(p.midi))));
        if (t.start) marks.unshift(at(t.start, "source", named(t, t.root)));
        if (answered) {
          // Al fallar, una forma posible sin pisar las cuerdas que ya tocó (una cuerda, una nota); al acertar, solo lo que tocó.
          const rest = t.instrument !== "guitar" ? missingOf(t, taps) : miss ? t.targets.filter((p) => !taps.some((d) => d.string === p.string)) : [];
          rest.forEach((p) => marks.push(at(p, "answer", named(t, spell(p.midi)))));
          if (miss) marks.push(at(miss, "miss", named(t, spell(miss.midi))));
        }
        const node = board(t, marks, {
          barre: answered,
          label: `${IN_YOUR[t.instrument]}: arma ${t.name}`,
          onPick: answered ? undefined : (place) => pickAt(place),
        });
        // «Pista»: en guitarra, el diagrama al lado (del diagrama al mástil); en las demás, solo el texto.
        const diagram = hinted && t.instrument === "guitar" && !answered
          ? el("div", { class: "lo-cs__hint" }, drawChordBox(t.shape, { label: `Diagrama de ${t.name}` }))
          : "";
        const ask = !answered && !hinted
          ? el("button", { type: "button", class: "lo-btn lo-btn--ghost lo-cs__hintbtn", onclick: () => { hinted = true; say = hintSay(t); draw(); box.querySelector(".lo-cs__say")?.focus?.(); } }, "Pista")
          : "";
        box.replaceChildren(
          el("div", { class: `lo-cs__work${diagram ? " has-hint" : ""}` }, diagram, wrap(t, node)),
          answered ? "" : el("p", { class: "lo-cs__say", "aria-live": "polite", tabindex: "-1" }, say),
          ask,
        );
        if (focus && viaKeys) focusPlace(box, focus, { keys: KEYS });
      };
      const pickAt = (place) => {
        const verdict = judgeBuild(t, taps, place);
        sampler?.play(place.midi);
        if (verdict === "again") return;
        if (verdict === "octave") {
          say = `Esa es ${pretty(spell(place.midi))}, pero en otra octava: el arpegio sube desde la 1ª hasta su 8ª.`;
          return draw(place);
        }
        if (verdict === "wrong") {
          miss = place;
          return answer(false, { text: `Esa es ${spell(place.midi)}${placeSuffix(place)}: no es una nota de ${t.name}. ${t.explain}` });
        }
        // Una cuerda suena una sola nota: otro traste en una cuerda ya tocada reemplaza al anterior.
        const before = taps.findIndex((p) => p.string === place.string && t.instrument === "guitar");
        if (before >= 0) taps.splice(before, 1);
        taps.push(place);
        if (!missingOf(t, taps).length) return answer(true, { text: `¡${t.name} armado! ${t.explain}` });
        const left = missingOf(t, taps).length;
        const degree = degreeOf(place.midi, t.root, t.quality);
        say = `${pretty(spell(place.midi))}, la ${degree === "1ª" && t.instrument === "bass" ? "8ª" : degree}. ${left === 1 ? "Falta una." : `Faltan ${left}.`}`;
        return draw(place);
      };
      draw();
      return box;
    },
  };
}

/** «¿Qué acorde es?»: la forma sin nombres. En guitarra, el diagrama; en el teclado, las teclas; en el bajo, el arpegio. */
function nameQuiz(t) {
  const visual = (answered) => {
    if (t.instrument === "guitar") {
      return el("div", { class: "lo-cs__single" }, drawChordBox(t.shape, { label: answered ? `Diagrama de ${t.name}` : "Diagrama de un acorde" }));
    }
    // Sin nombres: en el teclado, las teclas en dorado; en el bajo, cada punto con su grado (la 1ª, de otro color).
    const marks = answered
      ? namedMarks(t, isKeys(t) ? "source" : "answer")
      : t.places.map((p, i) => at(p, isKeys(t) || (t.instrument === "bass" && i === 0) ? "source" : "note", isKeys(t) ? undefined : ["1", "3", "5", "8"][i]));
    return wrap(t, board(t, marks, { label: answered ? `${IN_YOUR[t.instrument]}: ${t.name}` : `${IN_YOUR[t.instrument]}: un acorde` }));
  };
  return {
    eyebrow: { guitar: "Mira el diagrama", keyboard: "Mira las teclas", bass: "Mira el arpegio" }[t.instrument],
    ask: "¿Qué acorde es?",
    choices: t.choices,
    choiceKind: "chord",
    correct: t.correct,
    explain: t.explain,
    recap: `¿Qué acorde es? Era ${t.name}. ${t.explain}`,
    visual,
    replay: { label: "▶ Oír el acorde", play: (s) => playChord(s, t) },
    onAnswer: (s) => playForm(s, t),
  };
}

/** «¿Qué nota suena aquí?»: la forma en tu instrumento y un lugar marcado con «?». */
function noteQuiz(t) {
  const spell = spellerOf(t);
  const where = isKeys(t)
    ? "¿Qué nota es la tecla marcada?"
    : ["¿Qué nota suena en la ", el("strong", {}, `${t.mark.string}ª cuerda`), t.mark.fret === 0 ? " al aire?" : `, traste ${t.mark.fret}?`];
  const visual = (answered) => {
    const marks = answered
      ? t.places.map((p) => at(p, p === t.mark ? "answer" : isKeys(t) ? "source" : "note", named(t, spell(p.midi))))
      : t.places.map((p) => (p === t.mark ? at(p, isKeys(t) ? "source" : "touch", "?") : at(p, isKeys(t) ? "source" : "note", "")));
    return wrap(t, board(t, marks, { barre: true, label: `${IN_YOUR[t.instrument]}: ${t.name} con una nota marcada` }));
  };
  return {
    eyebrow: { guitar: `En esta forma de ${t.name}`, keyboard: `En estas teclas de ${t.name}`, bass: `En este arpegio de ${t.name}` }[t.instrument],
    big: undefined,
    ask: where,
    choices: t.choices,
    choiceKind: "note",
    correct: t.correct,
    explain: t.explain,
    recap: `La nota marcada en ${t.name}. ${t.explain}`,
    visual,
    replay: { label: "▶ Oír el acorde", play: (s) => playChord(s, t) },
    onAnswer: (s) => { s?.play(t.mark.midi); playChord(s, t, 0.9); },
  };
}

function toQuiz(t, sampler) {
  if (t.type === "build") return buildQuiz(t, sampler);
  if (t.type === "name") return nameQuiz(t);
  return noteQuiz(t);
}

/** El ejemplo de la intro: tres acordes de la primera etapa en tu instrumento. */
const DEMO = {
  guitar: "G, C y Em: cada uno con su forma en el mástil. Toca cada uno.",
  keyboard: "G, C y Em: tres teclas cada uno. Toca cada uno.",
  bass: "G, C y Em: el arpegio de cada uno, desde su raíz. Toca cada uno.",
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
    makeQuestion: (rng, at) => {
      const t = makeQuestion(rng, inst, at);
      return kindOf(t, toQuiz(t, sampler));
    },
    demo: ({ sampler: s }) => {
      const node = el("div", { class: `lo-cs__demo${inst === "guitar" ? "" : " lo-cs__demo--keys"}` },
        ["G", "C", "Em"].map((name, i) => {
          const t = { instrument: inst, name, ...parseChord(name), ...formOf(inst, name) };
          const figure = inst === "guitar"
            ? drawChordBox(t.shape, { label: name })
            : board(t, namedMarks(t, inst === "keyboard" ? "source" : "note"), { label: `${IN_YOUR[inst]}: ${name}` });
          return el("button", { class: "lo-cs__demo-item lo-listen", style: `--i:${i}`, onclick: () => playForm(s, t) }, figure, chordLabel(name));
        }));
      return { node, caption: DEMO[inst] };
    },
  });
}
