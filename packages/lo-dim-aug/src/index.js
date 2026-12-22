// OA «Disminuidos y aumentados» (O45): tríadas con la 5ª alterada, en tu instrumento (guitarra, teclado o bajo).
// Tres preguntas mezcladas, por etapas: mover la 5ª tocando, decir qué acorde es una forma y oír cuál suena.
import { drawInstrument, focusPlace, IN_YOUR, placeSuffix, spellingOf } from "@saul-music/instruments";
import { el, forInstrument, instrumentId, kindOf, mountChoiceQuiz, pretty } from "@saul-music/lo-kit";
import { chordName, FRETS, formOf, judgeMove, KEYS, makeQuestion, notesOf } from "./theory.js";

export * from "./theory.js";

const isKeys = (t) => t.instrument === "keyboard";
const named = (t, name) => (isKeys(t) ? name : pretty(name));
const at = (place, kind, label) => ({ ...place, kind, label });
const wrap = (t, node) => (isKeys(t) ? node : el("div", { class: "lo-ins-tap" }, node));
const direction = (kind) => (kind === "dim" ? "abajo" : "arriba");

// ── Sonido ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** El acorde junto y después nota por nota. */
function play(s, midis, delay = 0, strum = 0.045) {
  if (!s) return;
  s.chord(midis, { delay, strum });
  s.sequence(midis, { delay: delay + 1.5, gap: 0.42 });
}
const playForm = (s, t, delay) => play(s, t.midis, delay, t.instrument === "guitar" ? 0.045 : 0);

// ── Dibujo ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const board = (t, marks, { onPick, label } = {}) => drawInstrument({ instrument: t.instrument, frets: FRETS[t.instrument], keys: KEYS, marks, onPick, label });
const NOTE = (t) => (isKeys(t) ? "hint" : "note");

/** Las tres notas de un acorde: la raíz en dorado y las otras dos del color de las notas del acorde. */
function chordMarks(t, places, names) {
  const spell = spellingOf(names);
  return places.map((p, i) => at(p, i === 0 ? "source" : NOTE(t), named(t, spell(p.midi))));
}

// ── Las preguntas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** «Mueve la 5ª»: el acorde base armado; se toca dónde queda la 5ª. Una nota que no es del acorde cierra la pregunta. */
function moveQuiz(t, sampler) {
  const spell = spellingOf([...t.notes, ...t.baseNotes]);
  let say = `Es ${pretty(t.fromName)}; su 5ª es ${pretty(t.oldFifth)}.`;
  let miss = null;
  return {
    eyebrow: t.kind === "dim" ? "Baja la 5ª" : "Sube la 5ª",
    big: t.name,
    bigKind: "chord",
    ask: `Mueve la 5ª de ${pretty(t.fromName)} medio tono ${direction(t.kind)}`,
    explain: t.explain,
    recap: `${t.name}: ${t.explain}`,
    replay: { label: `▶ Oír ${pretty(t.fromName)}`, play: (s) => play(s, t.baseMidis, 0, t.instrument === "guitar" ? 0.045 : 0) },
    onAnswer: (s, ok) => playForm(s, t, ok ? 0.6 : 0.3),
    answerOn: ({ answer, answered }) => {
      const box = el("div", { class: "lo-da__move" });
      let viaKeys = false;
      box.addEventListener("keydown", () => { viaKeys = true; }, true);
      box.addEventListener("pointerdown", () => { viaKeys = false; }, true);
      const draw = (focus) => {
        const marks = chordMarks(t, t.base, t.baseNotes);
        if (answered) {
          marks[2] = at(t.base[2], "touch", named(t, spell(t.fifthFrom.midi)));
          marks.push(at(t.fifthTo, "answer", named(t, t.newFifth)));
          if (miss) marks.push(at(miss, "miss", named(t, spell(miss.midi))));
        }
        const node = board(t, marks, { label: `${IN_YOUR[t.instrument]}: ${t.fromName}`, onPick: answered ? undefined : pickAt });
        box.replaceChildren(wrap(t, node), answered ? "" : el("p", { class: "lo-da__say", "aria-live": "polite" }, say));
        if (focus && viaKeys) focusPlace(box, focus, { keys: KEYS });
      };
      const pickAt = (place) => {
        sampler?.play(place.midi);
        const verdict = judgeMove(t, place);
        const n = spell(place.midi);
        if (verdict === "right") return answer(true, { text: `¡${t.name}! ${t.explain}` });
        if (verdict === "same") {
          say = `Esa es ${pretty(n)}, la 5ª justa: sin moverla sigue siendo ${pretty(t.fromName)}. Muévela medio tono hacia ${direction(t.kind)}.`;
          return draw(place);
        }
        if (verdict === "chord") {
          say = `Esa es ${pretty(n)}, y ya es parte del acorde. Busca la 5ª, ${pretty(t.oldFifth)}, y muévela.`;
          return draw(place);
        }
        miss = place;
        const wrongWay = place.midi % 12 === ((t.fifthFrom.midi + (t.kind === "dim" ? 1 : -1)) % 12 + 12) % 12;
        return answer(false, { text: wrongWay
          ? `Esa es ${n}${placeSuffix(place)}: moviste la 5ª hacia ${direction(t.kind === "dim" ? "aug" : "dim")}. ${t.name} la lleva hacia ${direction(t.kind)}.`
          : `Esa es ${n}${placeSuffix(place)}. La 5ª de ${t.fromName} es ${t.oldFifth}; en ${t.name} pasa a ${t.newFifth}.` });
      };
      draw();
      return box;
    },
  };
}

const figure = (t, { names, label }) => {
  const spell = spellingOf(t.notes);
  const marks = t.places.map((p, i) => at(p, i === 0 ? "source" : isKeys(t) ? "answer" : "note", names ? named(t, spell(p.midi)) : undefined));
  return wrap(t, board(t, marks, { label }));
};

/** «¿Qué acorde es?»: la forma sin nombres de nota y los cuatro tipos de la misma raíz. */
function identifyQuiz(t) {
  const eyebrow = { guitar: "Mira las notas", keyboard: "Mira las teclas", bass: "Mira el arpegio" }[t.instrument];
  const visual = (answered) => el("div", { class: `lo-da${isKeys(t) ? " lo-da--keys" : ""}` }, figure(t, { names: answered, label: answered ? `${IN_YOUR[t.instrument]}: ${t.answer}` : `${IN_YOUR[t.instrument]}: un acorde de raíz ${t.root}` }));
  return {
    eyebrow,
    big: t.root,
    bigKind: "note",
    ask: "¿Qué acorde es?",
    choices: t.choices,
    choiceKind: "chord",
    correct: t.correct,
    explain: t.explain,
    recap: t.explain,
    visual,
    replay: { label: "▶ Oír el acorde", play: (s) => playForm(s, t) },
    onAnswer: (s) => playForm(s, t),
  };
}

/** «¿Cuál suena?»: se oye; al responder se ve en tu instrumento. */
function earQuiz(t) {
  const visual = (answered) => el("div", { class: `lo-da${isKeys(t) ? " lo-da--keys" : ""}` },
    answered ? figure(t, { names: true, label: `${IN_YOUR[t.instrument]}: ${t.answer}` }) : el("p", { class: "lo-da__hint" }, "Escucha el acorde"));
  return {
    eyebrow: `Acorde con raíz ${t.root}`,
    ask: "¿Cuál suena?",
    choices: t.choices,
    choiceKind: "text",
    correct: t.correct,
    explain: t.explain,
    recap: `${t.answer}. ${t.explain}`,
    visual,
    onShow: (s) => playForm(s, t),
    replay: { label: "▶ Oír el acorde", play: (s) => playForm(s, t) },
  };
}

function toQuiz(t, sampler) {
  if (t.type === "move") return moveQuiz(t, sampler);
  if (t.type === "identify") return identifyQuiz(t);
  return earQuiz(t);
}

const DEMO = {
  guitar: "Cdim es Cm con la 5ª medio tono más abajo: G pasa a G♭. Caug es C con la 5ª medio tono más arriba: G pasa a G♯. Lo que cambia es siempre la 5ª.",
  keyboard: "Cdim es Cm con la 5ª medio tono más abajo: G pasa a G♭. Caug es C con la 5ª medio tono más arriba: G pasa a G♯. Lo que cambia es siempre la 5ª.",
  bass: "Cdim es Cm con la 5ª medio tono más abajo: G pasa a G♭. Caug es C con la 5ª medio tono más arriba: G pasa a G♯. Lo que cambia es siempre la 5ª.",
};

export function mount(container, { sampler, sfx, metadata, cover, next, instrument }) {
  const inst = instrumentId(instrument);
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst),
    sampler,
    sfx,
    cover,
    next,
    className: `lo-dimaug lo-dimaug--${inst}`,
    makeQuestion: (rng, round) => {
      const t = makeQuestion(rng, inst, round);
      return kindOf(t, toQuiz(t, sampler));
    },
    demo: ({ sampler: s }) => {
      const t = { instrument: inst, root: "C", kind: "dim", notes: notesOf("C", "dim"), ...formOf(inst, "C", "dim") };
      return {
        node: el("div", { class: `lo-da${isKeys(t) ? " lo-da--keys" : ""}` }, figure(t, { names: true, label: `${IN_YOUR[inst]}: ${chordName("C", "dim")}` })),
        caption: DEMO[inst],
        onReplay: () => playForm(s, t),
        replayLabel: "▶ Oír Cdim",
      };
    },
  });
}
