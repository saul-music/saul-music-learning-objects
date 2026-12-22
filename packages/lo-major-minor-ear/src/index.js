// OA «Luz y sombra» (O42): reconocer de oído si un acorde es mayor o menor, en tu instrumento (guitarra, bajo o teclado).
import { drawInstrument, IN_YOUR, isNote, placeSuffix, spellingOf, tapAnswer } from "@saul-music/instruments";
import { chordLabel, el, kindOf, mountChoiceQuiz, noteLabel, pretty, richText, svg } from "@saul-music/lo-kit";
import { chordName, FRETS, isThirdTap, KEYS, makeQuestion, qualityLabel, triad, voicing } from "./theory.js";

export * from "./theory.js";

const isKeys = (instrument) => instrument === "keyboard";
// En el mástil la marca lleva ♯ y ♭ reales; el teclado ya los pone solo.
const named = (instrument, name) => (isKeys(instrument) ? name : pretty(name));
const otherName = (t) => chordName(t.root, t.quality === "major" ? "minor" : "major");
const WHERE = { guitar: "la guitarra", bass: "el bajo", keyboard: "el teclado" };

/** Cómo suena un acorde: junto y después en arpegio, para que se oiga la 3ª. */
function playChord(sampler, v, delay = 0) {
  sampler?.chord(v.chord, { delay, strum: 0.04 });
  sampler?.sequence(v.arp, { delay: delay + 1.5, gap: 0.42 });
}

/** Disco de escucha: ondas que laten mientras se oye el acorde. */
function listenDisc(onClick) {
  const node = svg("svg", { viewBox: "0 0 200 200", class: "lo-ear__disc lo-listen", role: "button", tabindex: 0, "aria-label": "Volver a oír el acorde" });
  for (const r of [92, 74, 56]) node.append(svg("circle", { cx: 100, cy: 100, r, class: "ring" }));
  node.append(svg("circle", { cx: 100, cy: 100, r: 44, class: "core" }));
  node.append(svg("text", { x: 100, y: 116, class: "note" }, "♪"));
  node.addEventListener("click", onClick);
  node.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } });
  return node;
}

/** Ficha de respuesta con su ícono: sol para mayor, luna para menor. */
function moodChoice(text, major) {
  return {
    text,
    node: () => {
      const icon = svg("svg", { viewBox: "0 0 40 40", class: "lo-ear__mood", "aria-hidden": "true" });
      if (major) {
        icon.append(svg("circle", { cx: 20, cy: 20, r: 8.5, class: "sun" }));
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI / 4) * k;
          icon.append(svg("line", { x1: 20 + Math.cos(a) * 13, y1: 20 + Math.sin(a) * 13, x2: 20 + Math.cos(a) * 18, y2: 20 + Math.sin(a) * 18, class: "ray" }));
        }
      } else {
        icon.append(svg("path", { d: "M25 6a14 14 0 1 0 9 22A11 11 0 0 1 25 6z", class: "moon" }));
      }
      return el("span", { class: `lo-ear__choice ${major ? "is-major" : "is-minor"}` }, icon, el("b", {}, richText(text)));
    },
  };
}

/** El acorde en el instrumento, con la 3ª destacada: lo que se ve al responder. */
function chordBoard(t, v) {
  const inst = t.instrument;
  const spell = spellingOf(t.notes);
  const marks = v.places.map((p) => ({ ...p, kind: p.degree === 1 ? "answer" : isKeys(inst) ? "hint" : "note", label: named(inst, spell(p.midi)) }));
  const node = drawInstrument({
    instrument: inst, frets: v.frets ?? FRETS[inst], keys: v.keys ?? KEYS, marks,
    label: `${IN_YOUR[inst]}: ${t.name}, con su 3ª destacada`,
  });
  return isKeys(inst) ? node : el("div", { class: "lo-ins-tap" }, node);
}

/** La raíz y un «?»: el acorde sin decir si es mayor o menor. */
const askedChord = (root) => el("span", { class: "lo-ear__big" }, noteLabel(root), el("span", { class: "lo-ear__q" }, "?"));

/** «¿Mayor o menor?»: suena un acorde; al responder se ve en el instrumento y suena el otro para comparar. */
function earQuiz(t, sampler) {
  const play = (s) => playChord(s, t);
  const other = otherName(t);
  return {
    choices: [moodChoice("Mayor", true), moodChoice("Menor", false)],
    correct: t.correct,
    explain: `${t.explain} Escucha ${t.name} y, para comparar, ${other}.`,
    recap: `Sonaba ${t.name}. ${t.explain}`,
    eyebrow: "Escucha el acorde",
    big: "?",
    ask: "¿Es mayor o menor?",
    visual: (answered) => (answered
      ? el("div", { class: "lo-ear__reveal" }, el("p", { class: "lo-ear__symbol" }, chordLabel(t.name)), chordBoard(t, t))
      : el("div", { class: "lo-ear__listen" }, listenDisc(() => play(sampler)))),
    onShow: play,
    replay: { label: "▶ Oír otra vez", play },
    onAnswer: (s) => {
      s?.chord(t.chord, { delay: 0.35, strum: 0.04 });
      s?.chord(t.contrast.chord, { delay: 2.1, strum: 0.04 });
    },
  };
}

const STEP = 1.2; // segundos por acorde en la progresión

/** «En una progresión»: suenan cuatro acordes; la casilla que suena se ilumina; ¿el marcado es mayor o menor? */
function progressionQuiz(t) {
  let cells = [];
  const light = (i) => cells.forEach((c, k) => c.classList.toggle("is-on", k === i));
  const play = (s) => {
    t.sounds.forEach((midis, i) => s?.chord(midis, { delay: i * STEP, strum: 0.035, duration: STEP + 0.4 }));
    t.sounds.forEach((_, i) => setTimeout(() => light(i), i * STEP * 1000));
    setTimeout(() => light(-1), t.sounds.length * STEP * 1000);
  };
  return {
    choices: [moodChoice(`${t.root} mayor`, true), moodChoice(`${t.root} menor`, false)],
    correct: t.correct,
    explain: t.explain,
    recap: `En ${t.chords.join(" – ")}, el acorde ${t.at + 1}. ${describeShort(t)}`,
    eyebrow: "Escucha la progresión",
    big: askedChord(t.root),
    ask: `¿El acorde ${t.at + 1} es mayor o menor?`,
    visual: (answered) => {
      const row = el("ol", { class: "lo-ear__prog", "aria-label": "La progresión" }, t.chords.map((c, i) => {
        const asked = i === t.at;
        const state = asked ? (answered ? " is-answer" : " is-asked") : "";
        return el("li", { class: `lo-ear__cell${state}` },
          el("small", {}, String(i + 1)),
          el("b", {}, asked && !answered ? askedChord(t.root) : chordLabel(c)));
      }));
      cells = [...row.children];
      return row;
    },
    onShow: play,
    replay: { label: "▶ Oír la progresión", play },
    onAnswer: (s) => s?.chord(t.sounds[t.at], { delay: 0.35, strum: 0.04 }),
  };
}

const describeShort = (t) => {
  const [r, th] = triad(t.root, t.quality);
  return `${t.name}: la 3ª es ${th}, a ${t.quality === "major" ? 4 : 3} medios tonos de ${r}.`;
};

/** «Toca la 3ª que oíste»: la raíz marcada; vale la 3ª que sonó en cualquier lugar más agudo que ella. */
function thirdQuiz(t, sampler) {
  const inst = t.instrument;
  const spell = spellingOf([...t.notes, t.otherThird]);
  const play = (s) => playChord(s, t);
  const otherKind = t.quality === "major" ? "menor" : "mayor";
  return {
    eyebrow: "Escucha el acorde de",
    big: askedChord(t.root),
    ask: "Toca la 3ª que oíste, más aguda que la raíz",
    explain: t.explain,
    recap: `La 3ª de ${t.name}. ${t.explain}`,
    onShow: play,
    replay: { label: "▶ Oír el acorde", play },
    onAnswer: (s) => s?.chord(t.chord, { delay: 0.6, strum: 0.04 }),
    answerOn: tapAnswer({
      instrument: inst, frets: FRETS[inst], keys: KEYS,
      given: [{ ...t.start, kind: "source", label: named(inst, t.root) }],
      isRight: (place) => isThirdTap(t, place),
      answers: t.answers, answerLabel: t.answer,
      play: (midi) => sampler?.play(midi),
      listenOnly: (place) => place.midi === t.start.midi,
      label: `${IN_YOUR[inst]}: toca la 3ª del acorde de ${t.root} que oíste`,
      say: (ok, place) => {
        if (ok) return `¡Eso es! ${t.explain}`;
        if (isNote(t.otherThird, place.midi)) {
          return `Esa es ${t.otherThird}, la 3ª ${otherKind}: el acorde sonaba ${qualityLabel(t.quality)}, con ${t.answer}. ${t.explain}`;
        }
        if (isNote(t.answer, place.midi)) return `Esa es ${t.answer}, pero más grave que la raíz: la 3ª va arriba. ${t.explain}`;
        return `Esa es ${spell(place.midi)}${placeSuffix(place)}: no es una 3ª de ${t.root}. ${t.explain}`;
      },
    }),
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
    className: "lo-ear",
    makeQuestion: (rng, at = {}) => {
      const t = makeQuestion(rng, inst, at);
      return kindOf(t, t.type === "ear" ? earQuiz(t, sampler) : t.type === "progression" ? progressionQuiz(t) : thirdQuiz(t, sampler));
    },
    demo: ({ sampler: s }) => {
      const major = voicing(inst, "C", "major");
      const minor = voicing(inst, "C", "minor");
      const node = el("div", { class: "lo-ear__demo" },
        el("button", { class: "lo-ear__pair is-major lo-listen", onclick: () => playChord(s, major) },
          el("b", {}, chordLabel("C")), el("span", {}, "mayor · luz"), el("small", {}, richText("C – E – G"))),
        el("button", { class: "lo-ear__pair is-minor lo-listen", onclick: () => playChord(s, minor) },
          el("b", {}, chordLabel("Cm")), el("span", {}, "menor · sombra"), el("small", {}, richText("C – Eb – G"))));
      return {
        node,
        caption: `Solo cambia una nota: la 3ª. En C mayor es E (4 medios tonos sobre C); en C menor baja a Eb (3). Toca cada uno: suenan como en ${WHERE[inst]}.`,
      };
    },
  });
}
