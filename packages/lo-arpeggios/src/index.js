// OA «Escalera del acorde» (O41): el arpegio 1ª – 3ª – 5ª – 8ª, en tu instrumento (guitarra, bajo o teclado).
import { drawInstrument, focusPlace, IN_YOUR, isNote, placeSuffix, spellingOf, tapAnswer } from "@saul-music/instruments";
import { el, kindOf, mountChoiceQuiz, noteLabel, pretty } from "@saul-music/lo-kit";
import { FRETS, isStepTap, judgeTap, KEYS, ladderPlaces, makeQuestion, qualityLabel, rootPlace, semitonesOf, STEPS } from "./theory.js";

export * from "./theory.js";

const isKeys = (instrument) => instrument === "keyboard";
// En el mástil la marca lleva ♯ y ♭ reales; el teclado ya los pone solo.
const named = (instrument, name) => (isKeys(instrument) ? name : pretty(name));
const at = (place, kind, label) => ({ ...place, kind, label });
const wrap = (instrument, node) => (isKeys(instrument) ? node : el("div", { class: "lo-ins-tap" }, node));
const titleOf = (t) => `${t.root} ${qualityLabel(t.quality)}`;
const WHERE = { guitar: "el mástil", bass: "el mástil", keyboard: "el teclado" };
// La nota por la que se pregunta: en el teclado, una tecla resaltada; en el mástil, un círculo abierto (el mástil no tiene `hint`).
const askedKind = (instrument) => (isKeys(instrument) ? "hint" : "touch");

/** El instrumento con unas marcas, sin tocar. */
function board(instrument, marks, label) {
  return wrap(instrument, drawInstrument({ instrument, frets: FRETS[instrument], keys: KEYS, marks, label }));
}

/**
 * La escalera: cuatro peldaños que suben. Cada peldaño: { text, state } con `state` "asked" (el que se pide), "answer" (recién
 * llenado o revelado, con su animación), "done" (ya llenado) o nada.
 */
function ladder(cells) {
  return el("ol", { class: "lo-arp__ladder", "aria-label": "La escalera del acorde" },
    cells.map((c, i) => el("li", { class: `lo-arp__rung${c.state ? ` is-${c.state}` : ""}`, style: `--i:${i}` },
      el("small", {}, `${STEPS[i]}ª`),
      el("b", {}, /^[A-G]/.test(c.text) ? noteLabel(c.text) : c.text))));
}

const bigTitle = (t) => el("span", { class: "lo-arp__title" }, noteLabel(t.root), el("span", { class: "lo-arp__word" }, qualityLabel(t.quality)));

/** El arpegio desde una raíz y, después, el acorde: lo que suena al responder. */
const arpFrom = (rootMidi, quality) => semitonesOf(quality).map((s) => rootMidi + s);
const playArp = (s, midis, delay = 0) => {
  s?.sequence(midis, { gap: 0.4, delay });
  s?.chord(midis.slice(0, 3), { delay: delay + 1.8 });
};

/** «Arma el arpegio de D mayor»: la escalera se llena con cada acierto; el primer error cierra la pregunta. */
function buildQuiz(t, sampler) {
  const spell = spellingOf(t.notes);
  const inst = t.instrument;
  const title = titleOf(t);
  const taps = [];
  let miss = null;
  let say = `Toca una ${pretty(t.root)}: es la 1ª.`;
  const base = () => taps[0] ?? t.start;
  const midis = () => arpFrom(base().midi, t.quality);
  const oir = { label: "▶ Oír el arpegio", play: (s) => playArp(s, midis()) };
  return {
    eyebrow: "Arma el arpegio de",
    big: bigTitle(t),
    ask: "Toca la 1ª, la 3ª, la 5ª y la 8ª, de grave a agudo",
    explain: t.explain,
    recap: `Arma el arpegio de ${title}. ${t.explain}`,
    extras: [oir],
    // Si se completó, la 8ª acaba de sonar: el arpegio entero espera un poco.
    onAnswer: (s, ok) => playArp(s, midis(), ok ? 0.9 : 0.3),
    answerOn: ({ answer, answered }) => {
      const box = el("div", { class: "lo-arp lo-arp--build" });
      let viaKeys = false;
      box.addEventListener("keydown", () => { viaKeys = true; }, true);
      box.addEventListener("pointerdown", () => { viaKeys = false; }, true);
      const draw = (focus) => {
        const done = taps.length;
        const cells = t.notes.map((n, i) => {
          if (i < done) return { text: n, state: !answered && i === done - 1 ? "answer" : "done" };
          if (answered) return { text: n, state: "answer" };
          return i === done ? { text: "?", state: "asked" } : { text: "·" };
        });
        const marks = taps.map((p) => at(p, "answer", named(inst, spell(p.midi))));
        if (answered) {
          // Lo que faltaba se marca como respuesta, con su nombre, igual que en las otras preguntas que se tocan.
          ladderPlaces(inst, base(), t.quality, taps).slice(done).forEach((p, i) => marks.push(at(p, "answer", named(inst, t.notes[done + i]))));
          if (miss) marks.push(at(miss, "miss", named(inst, spell(miss.midi))));
        }
        const node = drawInstrument({
          instrument: inst, frets: FRETS[inst], keys: KEYS, marks,
          label: `${IN_YOUR[inst]}: arma el arpegio de ${title}`,
          onPick: answered ? undefined : (place) => pickAt(place),
        });
        box.replaceChildren(
          ladder(cells),
          wrap(inst, node),
          answered ? "" : el("p", { class: "lo-arp__say", "aria-live": "polite" }, say),
        );
        if (focus && viaKeys) focusPlace(box, focus, { keys: KEYS });
      };
      const pickAt = (place) => {
        sampler?.play(place.midi);
        const verdict = judgeTap(t, taps, place);
        const i = taps.length;
        const n = spell(place.midi);
        if (verdict === "again") return;
        if (verdict === "high") {
          say = `Esa ${pretty(t.root)} es muy aguda: arriba no cabe la escalera. Busca una más grave.`;
          return draw(place);
        }
        if (verdict === "octave") {
          say = STEPS[i] === 8
            ? `Esa es ${pretty(n)}, pero en otra octava: la 8ª está doce medios tonos arriba de la 1ª.`
            : `Esa es ${pretty(n)}, pero en otra octava: la ${STEPS[i]}ª va entre la 1ª y la 8ª.`;
          return draw(place);
        }
        if (verdict === "wrong") {
          miss = place;
          return answer(false, { text: `Esa es ${n}${placeSuffix(place)}. La ${STEPS[i]}ª de ${title} es ${t.notes[i]}. ${t.explain}` });
        }
        taps.push(place);
        if (taps.length === STEPS.length) return answer(true, { text: `¡Escalera completa! ${t.explain}` });
        say = `${pretty(n)} es la ${STEPS[i]}ª. Ahora, la ${STEPS[i + 1]}ª.`;
        return draw(place);
      };
      draw();
      return box;
    },
  };
}

/** «Toca la 3ª de D mayor»: la raíz marcada; vale la nota pedida en cualquier lugar más agudo que ella. */
function stepQuiz(t, sampler) {
  const spell = spellingOf(t.notes);
  const inst = t.instrument;
  const title = titleOf(t);
  const idx = STEPS.indexOf(t.step);
  const midis = arpFrom(t.start.midi, t.quality);
  // Un solo botón para oír (la barra no se parte en dos filas, C88): la raíz; el arpegio suena solo al responder.
  return {
    eyebrow: "Arpegio de",
    big: bigTitle(t),
    ask: `Toca su ${t.step}ª, más aguda que la 1ª`,
    explain: t.explain,
    recap: `La ${t.step}ª de ${title}. ${t.explain}`,
    onShow: (s) => s?.play(t.start.midi),
    replay: { label: `▶ Oír ${t.root}`, play: (s) => s?.play(t.start.midi) },
    onAnswer: (s) => playArp(s, midis, 0.6),
    visual: (answered) => ladder(t.notes.map((n, i) => {
      if (i === 0) return { text: n, state: "done" };
      if (answered) return { text: n, state: i === idx ? "answer" : "" };
      return i === idx ? { text: "?", state: "asked" } : { text: "·" };
    })),
    answerOn: tapAnswer({
      instrument: inst, frets: FRETS[inst], keys: KEYS,
      given: [at(t.start, "source", named(inst, t.root))],
      isRight: (place) => isStepTap(t, place),
      answers: t.answers, answerLabel: t.answer,
      play: (midi) => sampler?.play(midi),
      listenOnly: (place) => place.midi === t.start.midi,
      label: `${IN_YOUR[inst]}: toca la ${t.step}ª de ${title}`,
      say: (ok, place) => {
        if (ok) return `¡Eso es! ${t.explain}`;
        if (isNote(t.answer, place.midi)) return `Esa es ${t.answer}, pero más grave que la 1ª: la escalera sube. ${t.explain}`;
        return `Esa es ${spell(place.midi)}${placeSuffix(place)}. La ${t.step}ª de ${title} es ${t.answer}. ${t.explain}`;
      },
    }),
  };
}

/** «¿Qué paso es la nota marcada?»: la raíz y otra nota en el instrumento; 3ª, 5ª, 8ª o «No es del acorde». */
function whichQuiz(t) {
  const inst = t.instrument;
  const spell = spellingOf([...t.notes, t.note]);
  const idx = STEPS.findIndex((s) => `${s}ª` === t.answer);
  const both = (s) => s?.sequence([t.start.midi, t.target.midi], { gap: 0.6 });
  const midis = arpFrom(t.start.midi, t.quality);
  return {
    choices: t.choices,
    correct: t.correct,
    choiceKind: "text",
    explain: t.explain,
    recap: `${t.note} en ${titleOf(t)}: ${t.answer}. ${t.explain}`,
    eyebrow: "Arpegio de",
    big: bigTitle(t),
    ask: "¿Qué paso es la nota «?»?",
    onShow: both,
    replay: { label: "▶ Oír la 1ª y la nota", play: both },
    onAnswer: (s) => playArp(s, midis, 0.3),
    visual: (answered) => el("div", { class: "lo-arp" },
      ladder(t.notes.map((n, i) => {
        if (i === 0) return { text: n, state: "done" };
        if (answered) return { text: n, state: i === idx ? "answer" : "" };
        return { text: "·" };
      })),
      board(inst, [
        at(t.start, "source", named(inst, t.root)),
        at(t.target, answered && idx > 0 ? "answer" : askedKind(inst), answered ? named(inst, spell(t.target.midi)) : "?"),
      ], `${IN_YOUR[inst]}: la 1ª de ${titleOf(t)} y una nota marcada`)),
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
    className: "lo-arpeggios",
    makeQuestion: (rng, at = {}) => {
      const t = makeQuestion(rng, inst, at);
      return kindOf(t, t.type === "build" ? buildQuiz(t, sampler) : t.type === "step" ? stepQuiz(t, sampler) : whichQuiz(t));
    },
    demo: ({ sampler: s }) => {
      const places = ladderPlaces(inst, rootPlace(inst, "C"), "major");
      const notes = ["C", "E", "G", "C"];
      const node = el("div", { class: "lo-arp lo-arp--demo" },
        ladder(notes.map((n) => ({ text: n, state: "done" }))),
        board(inst, places.map((p, i) => at(p, "answer", notes[i])), `${IN_YOUR[inst]}: el arpegio de C mayor`));
      return {
        node,
        caption: `C mayor: C (1ª), E (3ª), G (5ª) y otra vez C (8ª). En ${WHERE[inst]}, de grave a agudo.`,
        onReplay: () => playArp(s, places.map((p) => p.midi)),
        replayLabel: "▶ Oír el arpegio",
      };
    },
  });
}
