// OA «Eco en el mástil» (O39): las notas de todo el mástil (o del teclado), por etapas, en tres preguntas: «toca G en la 4ª
// cuerda», «¿qué nota es?» y el eco (la nota marcada, sin nombre, en otra cuerda u otra octava).
// Uso: mount(elemento, { sampler, sfx, metadata, cover, next, instrument }) → devuelve una función para desmontar.
import { drawFretboard, drawInstrument, geometry, IN_YOUR, isNote, noteName, ordinal, placeName, placeSuffix, stringCount, tapAnswer } from "@saul-music/instruments";
import { drawKeyboard, el, forInstrument, kindOf, mountChoiceQuiz, pretty, svg } from "@saul-music/lo-kit";
import { KEYS, makeQuestion, octaveRelation, octaveZone, OPEN_STRINGS, TUNINGS } from "./theory.js";

export * from "./theory.js";

const midiAt = (string, fret, tuning = OPEN_STRINGS) => tuning[string] + fret;
const exampleName = (midi) => noteName(midi);

// El ejemplo de la intro dibuja el mástil completo con sus clases (O35); en pantallas angostas va vertical.
const VERTICAL_BELOW = 600; // px de ancho

/** El mástil completo (trastes 0 a 12); `targets` son los trastes que se pueden tocar en la cuerda destacada. */
function drawBoard({ orientation, tuning = OPEN_STRINGS, highlight, marks = [], targets = [], onPick }) {
  const node = drawFretboard({
    orientation, tuning, highlight, marks,
    targets: targets.map((fret) => ({ string: highlight, fret })),
    onPick: onPick && ((p) => onPick(p.fret)),
  });
  node.classList.add("lo-fn__board", `lo-fn__board--${orientation}`);
  if (stringCount(tuning) === 4) node.classList.add("lo-fn__board--bass");
  return node;
}

/** Ejemplo de la intro en el teclado: la misma nota en las dos octavas. */
function buildKeyDemo(example, play) {
  const [a, b] = [example.from.midi, example.to.midi];
  const node = drawKeyboard({
    from: KEYS[2][0], to: KEYS[2][1], zone: [b - (b % 12), b - (b % 12) + 11],
    marks: [{ midi: a, kind: "source", label: exampleName(a) }, { midi: b, kind: "answer", label: exampleName(b) }],
    label: `Teclado con ${exampleName(a)} en las dos octavas`,
  });
  node.classList.add("lo-fn__keys");
  return { node, caption: example.caption, onReplay: () => { play(a); play(b, 0.9); } };
}

/** Ejemplo de la intro: la misma nota en dos cuerdas, unidas por un arco que se dibuja. */
function buildDemo(example, orientation, play, tuning = OPEN_STRINGS) {
  const exMidi = midiAt(example.from.string, example.from.fret, tuning);
  const node = drawBoard({
    orientation,
    tuning,
    highlight: example.to.string,
    marks: [
      { kind: "source", string: example.from.string, fret: example.from.fret, label: exampleName(exMidi) },
      { kind: "answer", string: example.to.string, fret: example.to.fret, label: exampleName(exMidi) },
    ],
  });
  // Recorte a los trastes 0 a 8: el ejemplo no necesita más y así se lee en celular.
  const g = geometry(orientation, stringCount(tuning));
  const cut = g.L.nut + 8 * g.fretW + 4;
  node.setAttribute("viewBox", g.v ? `0 0 ${g.L.width} ${cut}` : `0 0 ${cut} ${g.L.height}`);
  // Arco entre las dos notas, curvado hacia afuera del mástil y recortado al borde de cada círculo.
  const P1 = g.pt(g.along(example.from.fret), g.across(example.from.string));
  const P2 = g.pt(g.along(example.to.fret), g.across(example.to.string));
  const dx = P2.x - P1.x, dy = P2.y - P1.y, len = Math.hypot(dx, dy);
  let nx = -dy / len, ny = dx / len;
  if (g.v ? nx < 0 : ny > 0) { nx = -nx; ny = -ny; } // horizontal: hacia arriba; vertical: hacia la derecha
  const ux = dx / len, uy = dy / len, r = 24;
  const A = { x: P1.x + ux * r, y: P1.y + uy * r };
  const B = { x: P2.x - ux * r, y: P2.y - uy * r };
  const bend = len * 0.45;
  const Cx = (A.x + B.x) / 2 + nx * bend, Cy = (A.y + B.y) / 2 + ny * bend;
  node.insertBefore(svg("path", { d: `M${A.x},${A.y} Q${Cx},${Cy} ${B.x},${B.y}`, class: "demo-arc", pathLength: 1 }), node.querySelector(".mark"));
  node.classList.add("lo-fn__board--demo");
  const onReplay = () => {
    node.classList.remove("is-playing");
    void node.getBoundingClientRect(); // reinicia la animación
    node.classList.add("is-playing");
    play(exMidi);
    play(midiAt(example.to.string, example.to.fret, tuning), 0.9);
  };
  requestAnimationFrame(() => node.classList.add("is-playing"));
  return { node, caption: example.caption, onReplay };
}

// En el mástil la marca lleva ♯ y ♭ reales; el teclado ya los pone solo.
const named = (instrument, name) => (instrument === "keyboard" ? name : pretty(name));
const range = ([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const capital = (text) => text[0].toUpperCase() + text.slice(1);

/**
 * El teclado de dos octavas, una sobre la otra cuando no caben lado a lado (así cada tecla se toca con el dedo). `target` es
 * la octava destacada; con `onPick`, las teclas se tocan.
 */
function octaves({ keys, marks, target, onPick, label }) {
  return el("div", { class: "lo-fn__octaves", role: "group", "aria-label": label }, [1, 2].map((n) => {
    const zone = octaveZone(n, keys);
    const node = drawKeyboard({
      from: zone[0], to: zone[1], zone: n === target ? zone : undefined,
      marks: marks.filter((m) => m.midi >= zone[0] && m.midi <= zone[1]),
      targets: onPick ? range(zone) : [], onPick: onPick && ((midi) => onPick({ midi })),
      keyLabel: (m) => `Tecla ${m - zone[0] + 1} de 12, ${ordinal(n)} octava`, label: `${ordinal(n)} octava`,
    });
    return el("figure", { class: `lo-fn__octave${n === target ? " is-target" : ""}` }, node, el("figcaption", {}, `${ordinal(n)} octava`));
  }));
}

/** El instrumento de la etapa, sin tocar (para «¿qué nota es?»). */
function board(t, marks, label) {
  if (t.instrument === "keyboard") return t.stage > 1 ? octaves({ keys: t.keys, marks, label }) : drawInstrument({ instrument: "keyboard", keys: t.keys, marks, label });
  return el("div", { class: "lo-ins-tap lo-fn__tap" }, drawInstrument({ instrument: t.instrument, frets: t.frets, marks, label }));
}

/** Las dos octavas listas para responder: lo mismo que `tapAnswer`, con una octava sobre la otra. */
function octavesAnswer({ keys, target, isRight, answers, answerLabel, given, play, say, label, listenOnly }) {
  let touched = null;
  return ({ answer, answered }) => {
    const marks = new Map(given(answered).map((m) => [m.midi, m]));
    if (answered) {
      for (const p of answers) marks.set(p.midi, { ...p, kind: "answer", label: answerLabel });
      if (touched && !isRight(touched)) marks.set(touched.midi, { ...touched, kind: "miss", label: noteName(touched.midi) });
    }
    return octaves({
      keys, target, label, marks: [...marks.values()],
      onPick: answered ? undefined : (place) => {
        play?.(place.midi);
        if (listenOnly?.(place)) return;
        touched = place;
        const ok = isRight(place);
        answer(ok, { text: say(ok, place) });
      },
    });
  };
}

/** Responder tocando: el mástil (o el teclado de una octava) con `tapAnswer`, o las dos octavas. */
function answerOn(t, o) {
  if (t.instrument === "keyboard" && t.stage > 1) return octavesAnswer({ ...o, keys: t.keys, target: t.octave });
  return tapAnswer({ ...o, instrument: t.instrument, frets: t.frets, keys: t.keys, highlight: t.string, boardClass: "lo-ins-tap lo-fn__tap" });
}

/** Dónde se pide: «en la 4ª cuerda», «en la 2ª octava» o, en el teclado de una octava, nada. */
const whereAsked = (t) => (t.string ? ` en la ${ordinal(t.string)} cuerda` : t.octave ? ` en la ${ordinal(t.octave)} octava` : "");

/** El mismo nombre en otro lugar que el pedido: «Esa es G, pero en la 6ª cuerda». */
function wrongPlace(t, place) {
  if (!isNote(t.name, place.midi)) return null;
  if (t.string) return `Esa es ${t.name}, pero en la ${ordinal(place.string)} cuerda.`;
  return `Esa es ${t.name}, pero en la otra octava.`;
}

/** «Toca G en la 4ª cuerda»: por su nombre, sin marca; vale cualquier lugar de la cuerda (o la octava) pedida. */
function tapQuiz(t, sampler) {
  const keys = t.instrument === "keyboard";
  return {
    eyebrow: IN_YOUR[t.instrument],
    big: t.name,
    bigKind: "note",
    ask: `Tócala${whereAsked(t) || (keys ? " en el teclado" : "")}`,
    explain: t.explain,
    recap: `${t.name}${whereAsked(t)}: ${t.explain}`,
    replay: { label: `▶ Oír ${t.name}`, play: (s) => s?.play(t.answers[0].midi) },
    answerOn: answerOn(t, {
      given: () => [],
      isRight: (place) => isNote(t.name, place.midi) && (t.string ? place.string === t.string : t.answers.some((p) => p.midi === place.midi)),
      answers: t.answers, answerLabel: named(t.instrument, t.name),
      play: (midi) => sampler?.play(midi),
      label: `${IN_YOUR[t.instrument]}: toca ${t.name}${whereAsked(t)}`,
      say: (ok, place) => (ok ? `¡Eso es! ${t.explain}` : `${wrongPlace(t, place) ?? `Esa es ${noteName(place.midi)}${placeSuffix(place)}.`} ${t.explain}`),
    }),
  };
}

/** «¿Qué nota es?»: un lugar marcado y cuatro nombres. */
function nameQuiz(t) {
  const keys = t.instrument === "keyboard";
  const mark = (answered) => [{ ...t.place, kind: answered ? "answer" : "source", label: answered ? named(t.instrument, t.name) : "?" }];
  return {
    choices: t.choices,
    correct: t.correct,
    choiceKind: "note",
    eyebrow: IN_YOUR[t.instrument],
    big: keys ? null : placeName(t.place),
    ask: keys ? "¿Qué nota es la tecla marcada?" : "¿Qué nota es?",
    explain: t.explain,
    recap: `${keys ? "La tecla marcada" : placeName(t.place)} es ${t.name}: ${t.explain}`,
    visual: (answered) => board(t, mark(answered), `${IN_YOUR[t.instrument]}: ${keys ? "una tecla marcada" : placeName(t.place)}`),
    onAnswer: (s) => s?.play(t.place.midi),
    extras: [{ label: `▶ Oír ${t.name}`, play: (s) => s?.play(t.place.midi) }],
  };
}

/** El eco: una nota marcada sin nombre; se toca la misma en la cuerda (u octava) destacada. */
function echoQuiz(t, sampler) {
  const src = (s) => s?.play(t.place.midi);
  return {
    eyebrow: "El eco",
    ask: `Toca la nota marcada${whereAsked(t)}`,
    explain: t.explain,
    recap: t.explain,
    onShow: src,
    replay: { label: "▶ Oír la marcada", play: src },
    answerOn: answerOn(t, {
      given: (answered) => [{ ...t.place, kind: "source", label: answered ? named(t.instrument, t.name) : "?" }],
      listenOnly: (place) => (t.place.string ? place.string === t.place.string && place.fret === t.place.fret : place.midi === t.place.midi),
      isRight: (place) => isNote(t.name, place.midi) && (t.string ? place.string === t.string : t.answers.some((p) => p.midi === place.midi)),
      answers: t.answers, answerLabel: named(t.instrument, t.name),
      play: (midi) => sampler?.play(midi),
      label: `${IN_YOUR[t.instrument]}: toca la nota marcada${whereAsked(t)}`,
      say: (ok, place) => (ok
        ? `¡Eso es ${t.name}! ${capital(octaveRelation(t.place.midi, place.midi))}.`
        : `${wrongPlace(t, place) ?? `Esa es ${noteName(place.midi)}${placeSuffix(place)}.`} ${t.explain}`),
    }),
  };
}

export function mount(container, { sampler, sfx, metadata: meta, cover, next, instrument = "guitar" }) {
  const inst = IN_YOUR[instrument] ? instrument : "guitar";
  const metadata = forInstrument(meta, inst);
  const tuning = TUNINGS[inst] ?? OPEN_STRINGS;
  const play = (midi, delay = 0) => sampler?.play(midi, { delay });
  // El ejemplo de la intro: el mástil vertical en pantallas angostas, para que quepan los trastes.
  const orientation = () => ((container.clientWidth || globalThis.innerWidth || 1024) < VERTICAL_BELOW ? "vertical" : "horizontal");
  return mountChoiceQuiz(container, {
    metadata,
    sampler,
    sfx,
    cover,
    next,
    className: "lo-fn",
    makeQuestion: (rng, at) => {
      const t = makeQuestion(rng, inst, at);
      return kindOf(t, t.type === "tap" ? tapQuiz(t, sampler) : t.type === "name" ? nameQuiz(t) : echoQuiz(t, sampler));
    },
    demo: () => (inst === "keyboard" ? buildKeyDemo(metadata.pedagogy.example, play) : buildDemo(metadata.pedagogy.example, orientation(), play, tuning)),
  });
}
