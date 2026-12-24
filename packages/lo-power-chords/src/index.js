// OA «Acordes de quinta» (O44): X5 = raíz + 5ª, sin 3ª, en tu instrumento (guitarra, teclado o bajo).
// Tres preguntas mezcladas: armar el acorde tocando, decir si es X, Xm o X5 por su forma y oír si tiene 3ª.
import { drawInstrument, focusPlace, IN_YOUR, placeSuffix, spellingOf } from "@saul-music/instruments";
import { drawChordBox } from "@saul-music/lo-chord-shapes";
import { drawBassBox, el, forInstrument, instrumentId, kindOf, mountChoiceQuiz, pretty } from "@saul-music/lo-kit";
import { chordName, FRETS, formOf, joinNotes, judgeBuild, KEYS, makeQuestion, missingOf, notesOf } from "./theory.js";

export * from "./theory.js";

const isKeys = (t) => t.instrument === "keyboard";
const named = (t, name) => (isKeys(t) ? name : pretty(name));
const at = (place, kind, label) => ({ ...place, kind, label });
const wrap = (t, node) => (isKeys(t) ? node : el("div", { class: "lo-ins-tap" }, node));

// ── Sonido ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** El acorde junto y después nota por nota (sin la raíz de arriba). */
function play(s, t, delay = 0) {
  if (!s) return;
  if (t.instrument === "bass") {
    s.sequence(t.midis, { delay, gap: 0.4 });
    return;
  }
  s.chord(t.midis, { delay, strum: t.instrument === "guitar" ? 0.045 : 0 });
  s.sequence(t.midis.slice(0, t.kind === "power" ? 2 : 3), { delay: delay + 1.5, gap: 0.42 });
}

// ── Dibujo ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Diagrama de guitarra de un X5: la raíz con el índice, la 5ª con el anular y la raíz de arriba con el meñique. */
function powerBox(shape, label) {
  const f = [-1, -1, -1, -1, -1, -1];
  const d = [0, 0, 0, 0, 0, 0];
  [[shape.root, 1], [shape.fifth, 3], [shape.octave, 4]].forEach(([p, finger]) => { f[6 - p.string] = p.fret; d[6 - p.string] = finger; });
  return drawChordBox({ f, d, b: [] }, { label });
}

/** Lo que se ve de un acorde sin tocar: diagrama (guitarra), teclas (teclado) o arpegio (bajo). */
function figure(t, { names = false, label } = {}) {
  if (t.instrument === "guitar") {
    return el("div", { class: "lo-pw__box" }, t.kind === "power" ? powerBox(t.shape, label) : drawChordBox(t.chordShape, { label }));
  }
  if (t.instrument === "bass") {
    const dots = t.places.map((p, i) => ({ string: p.string, fret: p.fret, midi: p.midi, root: i === 0 || i === t.places.length - 1 }));
    return el("div", { class: "lo-pw__box" }, drawBassBox({ dots, label }));
  }
  const spell = spellingOf(t.notes);
  const marks = t.places.map((p, i) => ({ midi: p.midi, kind: i === 0 ? "source" : "answer", label: names ? spell(p.midi) : undefined }));
  return drawInstrument({ instrument: "keyboard", keys: KEYS, marks, label });
}

const board = (t, marks, { onPick, label } = {}) => drawInstrument({ instrument: t.instrument, frets: FRETS[t.instrument], keys: KEYS, marks, onPick, label });

// ── Las preguntas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const ASK = { guitar: "Toca su raíz y su 5ª", keyboard: "Toca su raíz y su 5ª", bass: "Toca su 5ª" };

/** La ayuda de «Pista»: no viene sola, la pide la persona. */
function firstSay(t) {
  if (t.instrument === "guitar") return "La raíz, en la 6ª o la 5ª cuerda; la 5ª, al lado, dos trastes arriba.";
  if (t.instrument === "keyboard") return "Son dos notas: la raíz y la 5ª, en cualquier octava.";
  return `La raíz, ${pretty(t.root)}, ya está. Sube siete medios tonos.`;
}

/** «Arma el acorde»: cada toque suena y queda marcado; una nota que no es del acorde cierra la pregunta. */
function buildQuiz(t, sampler) {
  const spell = spellingOf(t.notes);
  const taps = [];
  const extras = [];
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
    replay: { label: "▶ Oír el acorde", play: (s) => play(s, { ...t }) },
    // Completo, la última nota acaba de sonar: el acorde entero espera un poco.
    onAnswer: (s, ok) => play(s, t, ok ? 0.6 : 0.3),
    answerOn: ({ answer, answered }) => {
      const box = el("div", { class: "lo-pw__build" });
      let viaKeys = false;
      box.addEventListener("keydown", () => { viaKeys = true; }, true);
      box.addEventListener("pointerdown", () => { viaKeys = false; }, true);
      const draw = (focus) => {
        const marks = [...taps, ...extras].map((p) => at(p, "answer", named(t, spell(p.midi))));
        if (t.start) marks.unshift(at(t.start, "source", named(t, t.root)));
        if (answered) {
          missingOf(t, taps).forEach((p) => marks.push(at(p, "answer", named(t, spell(p.midi)))));
          if (miss) marks.push(at(miss, "miss", named(t, spell(miss.midi))));
        }
        const node = board(t, marks, { label: `${IN_YOUR[t.instrument]}: arma ${t.name}`, onPick: answered ? undefined : (place) => pickAt(place) });
        const ask = !answered && !hinted
          ? el("button", { type: "button", class: "lo-btn lo-btn--ghost lo-pw__hintbtn", onclick: () => { hinted = true; say = firstSay(t); draw(); } }, "Pista")
          : "";
        box.replaceChildren(wrap(t, node), answered ? "" : el("p", { class: "lo-pw__say", "aria-live": "polite" }, say), ask);
        if (focus && viaKeys) focusPlace(box, focus, { keys: KEYS });
      };
      const pickAt = (place) => {
        sampler?.play(place.midi);
        const verdict = judgeBuild(t, taps, place);
        const n = spell(place.midi);
        if (verdict === "again") return;
        if (verdict === "extra") {
          extras.push(place);
          say = `Esa es la raíz de arriba (${pretty(n)}): suena bien, pero basta con la raíz y la 5ª.`;
          return draw(place);
        }
        if (verdict === "elsewhere") {
          say = `Esa es ${pretty(n)}, del acorde, pero en otro lugar. ${firstSay(t)}`;
          return draw(place);
        }
        if (verdict === "wrong") {
          miss = place;
          return answer(false, { text: `Esa es ${n}${placeSuffix(place)}. ${t.name} es ${joinNotes(t.notes)}: no lleva esa nota.` });
        }
        taps.push(place);
        if (!missingOf(t, taps).length) return answer(true, { text: `¡${t.name} armado! ${t.explain}` });
        say = `${pretty(n)}. Falta la ${missingOf(t, taps)[0] === t.targets[0] && t.instrument !== "bass" ? "raíz" : "5ª"}.`;
        return draw(place);
      };
      draw();
      return box;
    },
  };
}

/** «¿Es X, Xm o X5?»: la forma sin nombres de nota. */
function identifyQuiz(t) {
  const eyebrow = { guitar: "Mira el diagrama", keyboard: "Mira las teclas", bass: "Mira el arpegio" }[t.instrument];
  const visual = (answered) => {
    const node = figure(t, { names: answered, label: answered ? `${IN_YOUR[t.instrument]}: ${t.answer}` : `${IN_YOUR[t.instrument]}: un acorde` });
    return el("div", { class: `lo-pw${isKeys(t) ? " lo-pw--keys" : ""}` }, node);
  };
  return {
    eyebrow,
    big: t.root,
    bigKind: "note",
    ask: "¿Es mayor, menor o de quinta?",
    choices: t.choices,
    choiceKind: "chord",
    correct: t.correct,
    explain: t.explain,
    recap: `${t.answer}. ${t.explain}`,
    visual,
    replay: { label: "▶ Oír el acorde", play: (s) => play(s, t) },
    onAnswer: (s) => play(s, t),
  };
}

/** «¿Tiene 3ª?»: se oye; al responder se ve en tu instrumento. */
function thirdQuiz(t) {
  const visual = (answered) => el("div", { class: `lo-pw${isKeys(t) ? " lo-pw--keys" : ""}` },
    answered ? figure(t, { names: true, label: `${IN_YOUR[t.instrument]}: ${t.answer}` }) : el("p", { class: "lo-pw__hint" }, "Escucha el acorde"));
  return {
    eyebrow: `Acorde con raíz ${t.root}`,
    ask: "¿Tiene 3ª?",
    choices: t.choices,
    choiceKind: "text",
    correct: t.correct,
    explain: t.explain,
    recap: `¿Tiene 3ª? ${t.explain}`,
    visual,
    onShow: (s) => play(s, t),
    replay: { label: "▶ Oír el acorde", play: (s) => play(s, t) },
  };
}

function toQuiz(t, sampler) {
  if (t.type === "build") return buildQuiz(t, sampler);
  if (t.type === "identify") return identifyQuiz(t);
  return thirdQuiz(t);
}

const DEMO = {
  guitar: "E5 son solo E y B: la raíz, en la 6ª cuerda, y la 5ª, en la cuerda de al lado dos trastes más arriba. Sin 3ª, ni mayor ni menor: suena abierto y firme.",
  keyboard: "E5 son solo E y B: la raíz y la 5ª. Sin 3ª, ni mayor ni menor: suena abierto y firme.",
  bass: "E5 son solo E y B: la raíz y, siete medios tonos más arriba, la 5ª. Sin 3ª, ni mayor ni menor: suena abierto y firme.",
};

export function mount(container, { sampler, sfx, metadata, cover, next, instrument }) {
  const inst = instrumentId(instrument);
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst),
    sampler,
    sfx,
    cover,
    next,
    className: `lo-power lo-power--${inst}`,
    makeQuestion: (rng) => {
      const t = makeQuestion(rng, inst);
      return kindOf(t, toQuiz(t, sampler));
    },
    demo: ({ sampler: s }) => {
      const t = { instrument: inst, root: "E", kind: "power", notes: notesOf("E", "power"), ...formOf(inst, "E", "power", () => 0) };
      return {
        node: el("div", { class: `lo-pw${isKeys(t) ? " lo-pw--keys" : ""}` }, figure(t, { names: true, label: `${IN_YOUR[inst]}: ${chordName("E", "power")}` })),
        caption: DEMO[inst],
        onReplay: () => play(s, t),
        replayLabel: "▶ Oír E5",
      };
    },
  });
}
