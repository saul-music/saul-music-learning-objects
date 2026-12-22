// OA «Enarmonía: mismo sonido, otro nombre» (O38): las teclas negras con sus dos nombres, en tu instrumento.
import { drawInstrument, IN_YOUR, isNote, noteName, placeName, placeSuffix, tapAnswer } from "@saul-music/instruments";
import { el, kindOf, mountChoiceQuiz, pretty, spoken } from "@saul-music/lo-kit";
import { FRETS, KEYS, makeQuestion } from "./theory.js";

export * from "./theory.js";

// En el mástil la marca lleva ♯ y ♭ reales; el teclado ya los pone solo.
const named = (instrument, name) => (instrument === "keyboard" ? name : pretty(name));

/** El instrumento con unas marcas, sin tocar. */
function board(instrument, marks, label) {
  const node = drawInstrument({ instrument, frets: FRETS, keys: KEYS, marks, label });
  return instrument === "keyboard" ? node : el("div", { class: "lo-ins-tap" }, node);
}

/** «Toca Eb»: vale cualquier lugar con ese sonido (es el mismo que D#). */
function findQuiz(t, sampler) {
  const keys = t.instrument === "keyboard";
  const count = t.places.length;
  const there = keys ? "en la tecla marcada" : count > 1 ? "en los lugares marcados" : "en el lugar marcado";
  const listed = keys ? "una tecla negra" : t.places.map(placeName).join(" y ");
  return {
    eyebrow: IN_YOUR[t.instrument],
    big: t.name,
    bigKind: "note",
    ask: keys ? "Toca esta nota en el teclado" : "Toca esta nota en el mástil",
    explain: t.explain,
    recap: `${t.name} (o ${t.twin}): ${listed}.`,
    replay: { label: `▶ Oír ${t.name}`, play: (s) => s?.play(t.places[0].midi) },
    answerOn: tapAnswer({
      instrument: t.instrument, frets: FRETS, keys: KEYS,
      isRight: (place) => isNote(t.name, place.midi),
      answers: t.places, answerLabel: t.name,
      play: (midi) => sampler?.play(midi),
      label: `${IN_YOUR[t.instrument]}: toca ${t.name}`,
      say: (ok, place) => (ok
        ? `¡Eso es! ${t.name} se dice ${spoken(t.name)}, y ese mismo sonido también se llama ${t.twin}.`
        : `Esa es ${noteName(place.midi)}${placeSuffix(place)}. ${t.name} (o ${t.twin}) está ${there}.`),
    }),
  };
}

/** «¿Qué otro nombre tiene Bb?»: la nota marcada; al responder, el mismo lugar con su otro nombre. */
function twinQuiz(t) {
  const play = (s) => s?.play(t.places[0].midi);
  return {
    choices: t.choices,
    correct: t.correct,
    explain: t.explain,
    recap: `${t.name} = ${t.answer}.`,
    eyebrow: "Dos nombres, un sonido",
    big: t.name,
    bigKind: "note",
    ask: "¿Qué otro nombre tiene?",
    choiceKind: "note",
    visual: (answered) => board(t.instrument,
      t.places.map((p) => ({ ...p, kind: answered ? "answer" : "source", label: named(t.instrument, answered ? t.answer : t.name) })),
      `${IN_YOUR[t.instrument]}: ${t.name}`),
    onShow: play,
    replay: { label: "▶ Oír la nota", play },
  };
}

/** D, Eb y E en una cuerda (o en el teclado): la tecla negra entre D y E. */
const D_E = {
  guitar: [{ string: 4, fret: 0, midi: 50 }, { string: 4, fret: 1, midi: 51 }, { string: 4, fret: 2, midi: 52 }],
  bass: [{ string: 2, fret: 0, midi: 38 }, { string: 2, fret: 1, midi: 39 }, { string: 2, fret: 2, midi: 40 }],
  keyboard: [{ midi: 62 }, { midi: 63 }, { midi: 64 }],
};

export function mount(container, { sampler, sfx, metadata, cover, next, instrument = "guitar" }) {
  const inst = IN_YOUR[instrument] ? instrument : "guitar";
  return mountChoiceQuiz(container, {
    metadata,
    sampler,
    sfx,
    cover,
    next,
    className: "lo-enharmonic",
    makeQuestion: (rng) => {
      const t = makeQuestion(rng, inst);
      return kindOf(t, t.type === "find" ? findQuiz(t, sampler) : twinQuiz(t));
    },
    demo: ({ sampler: s }) => {
      const [d, black, e] = D_E[inst];
      return {
        node: board(inst, [{ ...d, kind: "source", label: "D" }, { ...black, kind: "answer", label: named(inst, "Eb") }, { ...e, kind: "source", label: "E" }],
          `${IN_YOUR[inst]}: D, la nota negra y E`),
        caption: "Entre D y E hay una sola nota: D subida medio tono (D#) o E bajada medio tono (Eb). Dos nombres, un sonido.",
        onReplay: () => s?.sequence([d.midi, black.midi, e.midi], { gap: 0.45 }),
        replayLabel: "▶ Oír D, Eb y E",
      };
    },
  });
}
