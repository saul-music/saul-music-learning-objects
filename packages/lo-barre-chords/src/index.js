// OA «Cejilla en movimiento»: el juego usa la pieza compartida de la ruta Intermedio (chord-core), con diagramas de guitarra.
// Con el instrumento (O30): en el bajo, el patrón movible de arpegio; en el teclado, «el acorde en movimiento».
import { mountTheoryGame } from "@saul-music/chord-core";
import { notesOf } from "@saul-music/chord-core/theory";
import { shapeMidis } from "@saul-music/lo-chord-shapes";
import { forInstrument, instrumentId } from "@saul-music/lo-kit";
import { bassPatternOf, FORMS, keyChordOf, keyNameOf, makeQuestion as makeRaw, nameOf, shapeOf } from "./theory.js";

export * from "./theory.js";

const bassItems = (...items) => ({ kind: "bass", items });
const KEYS = { from: 48, to: 71 };
/** Las teclas de un acorde, con el nombre de cada nota bien escrito. */
const keyMarks = (midis, chordName, kind) => {
  const minor = chordName.endsWith("m");
  const names = notesOf(minor ? chordName.slice(0, -1) : chordName, minor ? "m" : "");
  return midis.map((m, i) => ({ midi: m, kind, label: names[i] }));
};
const keyboard = (...marks) => ({ kind: "keyboard", ...KEYS, marks: marks.flat() });

/** Pasa la pregunta de datos al formato del juego: figura (antes y después de responder) y sonido. */
export function makeQuestion(rng, instrument = "guitar") {
  const q = makeRaw(rng, instrument);
  if (q.instrument === "bass") {
    const hear = (dots) => ({ label: "▶ Oír el arpegio", notes: dots.map((d) => d.midi), gap: 0.3 });
    if (q.type === "fret") return { ...q, play: hear(q.dots), playOnAnswer: true };
    if (q.type === "change") {
      const major = nameOf(q.form, "major", q.fret);
      return {
        ...q,
        visual: bassItems({ name: major, dots: q.dots }),
        visualAnswered: bassItems({ name: major, dots: q.dots, labels: true }, { name: `${major}m`, dots: q.dotsAnswered, labels: true }),
        play: hear(q.dotsAnswered), playOnAnswer: true,
      };
    }
    return { ...q, visual: bassItems({ name: "", dots: q.dots }), visualAnswered: bassItems({ name: q.answer, dots: q.dots, labels: true }), play: hear(q.dots), playOnAnswer: true };
  }
  if (q.instrument === "keyboard") {
    const hear = (keys) => ({ label: "▶ Oír el acorde", chords: [keys] });
    if (q.type === "fret") return { ...q, play: hear(q.keys), playOnAnswer: true };
    if (q.type === "change") {
      return {
        ...q,
        visual: keyboard(keyMarks(q.keys, q.big, "source")),
        visualAnswered: keyboard(keyMarks(q.keysAnswered, `${q.big}m`, "answer")),
        play: hear(q.keysAnswered), playOnAnswer: true,
      };
    }
    const from = keyNameOf(q.form, q.quality, 0);
    return {
      ...q,
      visual: keyboard(keyMarks(q.from, from, "source")),
      visualAnswered: keyboard(keyMarks(q.from, from, "hint"), keyMarks(q.keys, q.answer, "answer")),
      play: { label: "▶ Oír los dos acordes", chords: [q.from, q.keys], gap: 1.2 }, playOnAnswer: true,
    };
  }
  if (!q.shape) return q;
  const item = (shape, name = "") => ({ kind: "shapes", items: [{ name, shape }] });
  return {
    ...q,
    visual: item(q.shape, q.type === "change" ? nameOf(q.form, "major", q.fret) : ""),
    visualAnswered: q.type === "name" ? item(q.shape, q.answer) : { kind: "shapes", items: [{ name: nameOf(q.form, "major", q.fret), shape: q.shape }, { name: nameOf(q.form, "minor", q.fret), shape: q.shapeAnswered }] },
    play: { label: "▶ Oír el acorde", chords: [shapeMidis(q.shapeAnswered ?? q.shape)] }, playOnAnswer: true,
  };
}

const DEMOS = {
  guitar: {
    visual: { kind: "shapes", items: [{ name: "E", shape: { f: [0, 2, 2, 1, 0, 0], d: [0, 2, 3, 1, 0, 0], b: [] } }, { name: "F", shape: shapeOf("E", "major", 1) }] },
    caption: "Sube la forma de E un traste y el índice hace de cejilla: sale F. La raíz está en la cuerda 6, así que el traste de la cejilla da el nombre.",
    play: { label: "▶ Oír E y F", chords: [shapeMidis({ f: [0, 2, 2, 1, 0, 0] }), shapeMidis(shapeOf("E", "major", 1))], gap: 1.4 },
  },
  bass: {
    visual: bassItems({ name: "G", dots: bassPatternOf("E", "major", 3), labels: true }, { name: "A", dots: bassPatternOf("E", "major", 5), labels: true }),
    caption: "El mismo patrón, con la raíz en la 4ª cuerda: en el traste 3 es G y en el 5 es A. La cuerda de la raíz en ese traste da el nombre.",
    play: { label: "▶ Oír G y A", notes: [...bassPatternOf("E", "major", 3), ...bassPatternOf("E", "major", 5)].map((d) => d.midi), gap: 0.3 },
  },
  keyboard: {
    visual: keyboard(keyMarks(keyChordOf("C", "major", 0), "C", "hint"), keyMarks(keyChordOf("C", "major", 2), "D", "answer")),
    caption: "Sube todas las teclas de C dos semitonos y sale D: el acorde sigue siendo mayor y la raíz da el nombre. En D, la 3ª (F#) cae en una tecla negra, pero las distancias son las mismas.",
    play: { label: "▶ Oír C y D", chords: [keyChordOf("C", "major", 0), keyChordOf("C", "major", 2)], gap: 1.4 },
  },
};

export const mount = (container, ctx) => {
  const inst = instrumentId(ctx.instrument);
  return mountTheoryGame(container, { ...ctx, metadata: forInstrument(ctx.metadata, inst) }, {
    makeQuestion: (rng) => makeQuestion(rng, inst), demo: DEMOS[inst], className: `lo-barre-chords lo-barre-chords--${inst}`,
  });
};

export { FORMS };
