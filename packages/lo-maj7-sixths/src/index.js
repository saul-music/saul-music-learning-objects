// OA «maj7 y acordes de 6»: el juego usa la pieza compartida de la ruta Intermedio (chord-core). Con el instrumento (O51), 4 de cada 10
// preguntas se arman tocando las notas del acorde en la guitarra, el bajo o el teclado.
import { keyboardVisual, midisOf, playFn, toQuiz, visualNode } from "@saul-music/chord-core";
import { buildNotesQuiz } from "@saul-music/instruments";
import { forInstrument, instrumentId, mountChoiceQuiz } from "@saul-music/lo-kit";
import { makeInstrumentQuestion } from "./theory.js";

export * from "./theory.js";

const demo = {
  visual: keyboardVisual("C", "maj7"),
  caption: "Cmaj7 suma B, la 7ª mayor, a C mayor. C7 suma Bb: solo cambia una nota, por medio tono.",
  play: { label: "▶ Oír C, Cmaj7 y C7", chords: [midisOf("C", ""), midisOf("C", "maj7"), midisOf("C", "7")], gap: 1.5 },
};

export const mount = (container, ctx) => {
  const inst = instrumentId(ctx.instrument);
  const { metadata, sampler, sfx, cover, next } = ctx;
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst), sampler, sfx, cover, next, className: `lo-maj7-sixths lo-maj7-sixths--${inst}`,
    makeQuestion: (rng) => {
      const q = makeInstrumentQuestion(rng, inst);
      return q.type === "arm" ? buildNotesQuiz(q, sampler) : toQuiz(q);
    },
    demo: ({ sampler: s }) => ({ node: visualNode(demo.visual), caption: demo.caption, onReplay: () => playFn(demo.play)(s), replayLabel: demo.play.label }),
  });
};
