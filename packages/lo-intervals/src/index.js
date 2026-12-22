// OA «Ladrillos de la armonía» (O38): medio tono, tono e intervalos, en tu instrumento y de oído.
import { drawInstrument, IN_YOUR, isNote, noteName, placeSuffix, tapAnswer } from "@saul-music/instruments";
import { el, kindOf, mountChoiceQuiz, noteLabel, pretty } from "@saul-music/lo-kit";
import { FRETS, KEYS, makeQuestion } from "./theory.js";

export * from "./theory.js";

// En el mástil la marca lleva ♯ y ♭ reales; el teclado ya los pone solo.
const named = (instrument, name) => (instrument === "keyboard" ? name : pretty(name));
const at = (place, kind, label) => ({ ...place, kind, label });

/** El instrumento con unas marcas, sin tocar (las preguntas que se responden con alternativas). */
function board(instrument, marks, label) {
  const node = drawInstrument({ instrument, frets: FRETS, keys: KEYS, marks, label });
  return instrument === "keyboard" ? node : el("div", { class: "lo-ins-tap" }, node);
}

const pair = (from, to) => el("span", { class: "lo-iv__pair" },
  noteLabel(from), el("span", { class: "lo-iv__arrow", "aria-hidden": "true" }, "→"), to === "?" ? el("span", { class: "lo-iv__q" }, "?") : noteLabel(to));

/** «Toca medio tono arriba de E»: la partida marcada; vale el mismo sonido en cualquier lugar. */
function stepQuiz(t, sampler) {
  const keys = t.instrument === "keyboard";
  const size = t.semis === 1 ? "Medio tono" : "Un tono";
  const where = t.up ? "arriba" : "abajo";
  const there = keys ? "en la tecla marcada" : t.answers.length > 1 ? "en los lugares marcados" : "en el lugar marcado";
  return {
    eyebrow: `${size} ${where} de`,
    big: t.from,
    bigKind: "note",
    ask: keys ? "Tócalo en el teclado" : "Tócalo en el mástil",
    explain: t.explain,
    recap: t.explain,
    onShow: (s) => s?.play(t.start.midi),
    replay: { label: `▶ Oír ${t.from}`, play: (s) => s?.play(t.start.midi) },
    answerOn: tapAnswer({
      instrument: t.instrument, frets: FRETS, keys: KEYS,
      given: [at(t.start, "source", named(t.instrument, t.from))],
      isRight: (place) => place.midi === t.target,
      answers: t.answers, answerLabel: t.to,
      play: (midi) => sampler?.play(midi),
      label: `${IN_YOUR[t.instrument]}: toca ${size.toLowerCase()} ${where} de ${t.from}`,
      say: (ok, place) => {
        if (ok) return `¡Eso es! ${t.explain}`;
        // El mismo nombre en otra octava: la nota es la correcta, la altura no.
        if (isNote(t.to, place.midi)) {
          const n = Math.abs(place.midi - t.target) / 12;
          return `Esa es ${t.to}, pero ${n === 1 ? "una octava" : `${n} octavas`} más ${place.midi > t.target ? "aguda" : "grave"}${placeSuffix(place)}. ${size} ${where} de esta ${t.from} está ${there}.`;
        }
        return `Esa es ${noteName(place.midi)}${placeSuffix(place)}. ${size} ${where} de ${t.from} es ${t.to}, ${there}.`;
      },
    }),
  };
}

/** «¿Cuántos medios tonos hay de A a C#?»: las dos notas marcadas; al responder, cada paso con su número. */
function countQuiz(t) {
  const keys = t.instrument === "keyboard";
  const both = (s) => s?.sequence([t.start.midi, t.end.midi]);
  // Los pasos intermedios: en el teclado, teclas resaltadas; en el mástil, círculos abiertos con su número.
  const middle = Array.from({ length: t.semis - 1 }, (_, i) => (t.start.string
    ? { string: t.start.string, fret: t.start.fret + i + 1, kind: "touch", label: String(i + 1) }
    : { midi: t.start.midi + i + 1, kind: "hint", label: String(i + 1) }));
  return {
    choices: t.choices,
    correct: t.correct,
    explain: t.explain,
    recap: t.explain,
    eyebrow: "Cuenta los medios tonos",
    big: pair(t.from, t.to),
    ask: "¿Cuántos medios tonos hay, subiendo?",
    choiceKind: "number",
    visual: (answered) => board(t.instrument, [
      at(t.start, "source", named(t.instrument, t.from)),
      ...(answered ? middle : []),
      at(t.end, answered ? "answer" : "source", named(t.instrument, t.to)),
    ], `${IN_YOUR[t.instrument]}: ${t.from} y ${t.to}${keys ? "" : ", en la misma cuerda"}`),
    onShow: both,
    replay: { label: "▶ Oír las dos notas", play: both },
  };
}

/** «¿Qué intervalo suena?»: se oye; la partida se ve y la otra nota aparece al responder. */
function earQuiz(t) {
  const play = (s) => { s?.sequence([t.start.midi, t.end.midi]); s?.chord([t.start.midi, t.end.midi], { delay: 1.1 }); };
  return {
    choices: t.choices,
    correct: t.correct,
    explain: t.explain,
    recap: t.explain,
    eyebrow: "Nombra el intervalo",
    big: pair(t.from, "?"),
    ask: "¿Qué intervalo suena?",
    choiceKind: "text",
    visual: (answered) => board(t.instrument, [
      at(t.start, "source", named(t.instrument, t.from)),
      ...(answered ? [at(t.end, "answer", named(t.instrument, t.to))] : []),
    ], `${IN_YOUR[t.instrument]}: el intervalo desde ${t.from}`),
    onShow: play,
    replay: { label: "▶ Oír el intervalo", play },
  };
}

/** C, E y G en el instrumento, como se tocan juntas: un acorde de C mayor hecho de distancias. */
const C_CHORD = {
  guitar: [{ string: 5, fret: 3, midi: 48 }, { string: 4, fret: 2, midi: 52 }, { string: 3, fret: 0, midi: 55 }],
  bass: [{ string: 3, fret: 3, midi: 36 }, { string: 2, fret: 2, midi: 40 }, { string: 1, fret: 0, midi: 43 }],
  keyboard: [{ midi: 60 }, { midi: 64 }, { midi: 67 }],
};

export function mount(container, { sampler, sfx, metadata, cover, next, instrument = "guitar" }) {
  const inst = IN_YOUR[instrument] ? instrument : "guitar";
  return mountChoiceQuiz(container, {
    metadata,
    sampler,
    sfx,
    cover,
    next,
    className: "lo-intervals",
    makeQuestion: (rng) => {
      const t = makeQuestion(rng, inst);
      return kindOf(t, t.type === "step" ? stepQuiz(t, sampler) : t.type === "count" ? countQuiz(t) : earQuiz(t));
    },
    demo: ({ sampler: s }) => {
      const notes = C_CHORD[inst];
      const midis = notes.map((p) => p.midi);
      return {
        node: board(inst, notes.map((p, i) => at(p, "source", ["C", "E", "G"][i])), `${IN_YOUR[inst]}: C, E y G`),
        caption: "De C a E hay cuatro medios tonos y de E a G, tres: con esas distancias se arma el acorde de C mayor.",
        onReplay: () => { s?.sequence(midis, { gap: 0.4 }); s?.chord(midis, { delay: 1.3 }); },
        replayLabel: "▶ Oír C, E y G",
      };
    },
  });
}
