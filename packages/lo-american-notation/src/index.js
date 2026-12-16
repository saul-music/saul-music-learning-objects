// OA «Do es C»: clave americana y nombres latinos, y la nota en tu instrumento (O37).
import { drawInstrument, isNote, noteName, placeName } from "@saul-music/instruments";
import { drawKeyboard, el, LETTERS, mountChoiceQuiz, pretty, spoken } from "@saul-music/lo-kit";
import { FIND_FRETS, KEYS, makeQuestion, midiOf, placesOf, SHOW_FRETS } from "./theory.js";

export * from "./theory.js";

const IN_YOUR = { guitar: "En tu guitarra", keyboard: "En tu teclado", bass: "En tu bajo" };
// En el mástil la marca lleva ♯ y ♭ reales, como en la lección; el teclado ya los pone solo.
const onBoard = (name) => pretty(name);

/**
 * La nota marcada en el instrumento (preguntas de letra). En el teclado, el mismo dibujo de siempre; en el mástil, todos sus
 * lugares del traste 0 al 4. Antes de responder, `hide` cambia el nombre por «?» (lo delataría).
 */
function noteOn(instrument, name, { answered, hide }) {
  const label = hide && !answered ? "?" : name;
  const kind = answered ? "answer" : "source";
  if (instrument === "keyboard") return drawKeyboard({ from: KEYS[0], to: KEYS[1], marks: [{ midi: midiOf(name), kind, label }], letters: answered });
  return el("div", { class: "lo-an__board" }, drawInstrument({
    instrument, frets: SHOW_FRETS, label: `${IN_YOUR[instrument]}: la nota marcada`,
    marks: placesOf(name, instrument, SHOW_FRETS).map((p) => ({ ...p, kind, label: onBoard(label) })),
  }));
}

/** «Toca C»: se responde tocando el instrumento; cuenta el primer toque y suena lo que se toca. */
function findQuiz(t, sampler) {
  const keys = t.instrument === "keyboard";
  const count = t.places.length;
  let touched = null;
  const there = keys ? "en la tecla marcada" : count > 1 ? "en los lugares marcados" : "en el lugar marcado";
  const listed = keys ? "" : `: ${t.places.map(placeName).join(" y ")}`;
  return {
    eyebrow: IN_YOUR[t.instrument],
    big: t.name,
    bigKind: "note",
    ask: keys ? "Toca esta nota en el teclado" : "Toca esta nota en el mástil",
    explain: t.explain,
    // El repaso del resultado: dónde estaba la nota.
    recap: keys ? `${t.name} (${spoken(t.name)}) es una tecla blanca.` : `${t.name} (${spoken(t.name)})${listed}.`,
    replay: { label: `▶ Oír ${t.name}`, play: (s) => s?.play(t.places[0].midi) },
    answerOn: ({ answer, answered }) => {
      const marks = [];
      if (answered) {
        for (const p of t.places) marks.push({ ...p, kind: "answer", label: t.name });
        if (touched && !isNote(t.name, touched.midi)) marks.push({ ...touched, kind: "miss", label: keys ? noteName(touched.midi) : onBoard(noteName(touched.midi)) });
      }
      const node = drawInstrument({
        instrument: t.instrument, frets: FIND_FRETS, keys: KEYS, marks,
        label: `${IN_YOUR[t.instrument]}: toca ${t.name}`,
        onPick: answered ? undefined : (place) => {
          touched = place;
          sampler?.play(place.midi);
          const ok = isNote(t.name, place.midi);
          const at = keys ? "" : ` (${placeName(place)})`;
          answer(ok, {
            text: ok
              ? `¡Eso es! ${t.name} se dice ${spoken(t.name)}.${count > 1 ? ` En estos trastes está en ${count} lugares: ahora los ves todos.` : ""}`
              : `Esa es ${noteName(place.midi)}${at}. ${t.name} está ${there}.`,
          });
        },
      });
      return keys ? node : el("div", { class: "lo-an__board" }, node);
    },
  };
}

/** Convierte la pregunta de la teoría en la pregunta del cuestionario (tarjeta, instrumento, sonido). */
function toQuiz(t, instrument, sampler) {
  if (t.type === "find") return findQuiz(t, sampler);
  const midi = midiOf(t.name);
  const play = (s) => s?.play(midi);
  const base = { choices: t.choices, correct: t.correct, explain: t.explain };
  if (t.type === "toSpoken") {
    return {
      ...base,
      eyebrow: "En clave americana",
      big: t.name,
      bigKind: "note",
      ask: "¿Cómo se dice en español?",
      recap: `${t.name} se dice ${spoken(t.name)}.`,
      visual: (answered) => noteOn(instrument, t.name, { answered }),
      onShow: play,
      replay: { label: "▶ Oír la nota", play },
    };
  }
  if (t.type === "toLetter") {
    return {
      ...base,
      eyebrow: "En español se dice",
      big: spoken(t.name),
      ask: "¿Cómo se escribe en clave americana?",
      choiceKind: "note",
      recap: `${spoken(t.name)} se escribe ${t.name}.`,
      // Antes de responder, el instrumento no lleva letras: delatarían la respuesta.
      visual: (answered) => noteOn(instrument, t.name, { answered, hide: true }),
      onShow: play,
      replay: { label: "▶ Oír la nota", play },
    };
  }
  const answerMidi = midiOf(t.answer);
  return {
    ...base,
    eyebrow: "El alfabeto musical",
    big: t.name,
    bigKind: "note",
    choiceKind: "note",
    ask: t.forward ? "¿Qué letra viene después?" : "¿Qué letra viene antes?",
    recap: t.explain,
    visual: (answered) => el("div", { class: "lo-an__ring" },
      // Antes de responder solo se ve la letra de partida: el resto del anillo delataría la vecina.
      LETTERS.map((l) => el("span", {
        class: `lo-an__letter${l === t.name ? " is-source" : ""}${answered && l === t.answer ? " is-answer" : ""}${answered || l === t.name ? "" : " is-hidden"}`,
        "aria-hidden": answered || l === t.name ? null : "true",
      }, answered || l === t.name ? l : "?"))),
    onShow: (sampler) => sampler?.play(midi),
    onAnswer: (sampler) => {
      // Hacia adelante sube y hacia atrás baja, aunque el alfabeto dé la vuelta (G → A, A → G).
      let to = answerMidi;
      if (t.forward && to < midi) to += 12;
      if (!t.forward && to > midi) to -= 12;
      sampler?.sequence([midi, to]);
    },
  };
}

export function mount(container, { sampler, sfx, metadata, cover, next, instrument = "guitar" }) {
  const inst = IN_YOUR[instrument] ? instrument : "guitar";
  return mountChoiceQuiz(container, {
    metadata,
    sampler,
    sfx,
    cover,
    next,
    className: "lo-an",
    makeQuestion: (rng) => toQuiz(makeQuestion(rng, inst), inst, sampler),
    demo: ({ sampler: s }) => {
      // Las siete notas en el instrumento: en el teclado con su nombre en español; en el mástil, en los primeros trastes.
      const node = inst === "keyboard"
        ? drawKeyboard({ from: 60, to: 71, letters: true, marks: LETTERS.map((l) => ({ midi: midiOf(l), kind: "hint", label: spoken(l).slice(0, 3) })) })
        : el("div", { class: "lo-an__board" }, drawInstrument({
          instrument: inst, frets: FIND_FRETS, label: `${IN_YOUR[inst]}: las siete notas en los primeros trastes`,
          marks: LETTERS.flatMap((l) => placesOf(l, inst).map((p) => ({ ...p, kind: "note", label: l }))),
        }));
      return {
        node,
        caption: "Siete letras, siete nombres: C D E F G A B se dicen Do Re Mi Fa Sol La Si.",
        onReplay: () => s?.sequence(LETTERS.map(midiOf).sort((a, b) => a - b), { gap: 0.35 }),
        replayLabel: "▶ Oír de C a B",
      };
    },
  });
}
