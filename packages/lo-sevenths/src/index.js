// OA «Séptimas»: el juego usa la pieza compartida de la ruta Intermedio (chord-core). Con el instrumento (O50), 4 de cada 10
// preguntas se arman tocando las notas del acorde en la guitarra, el bajo o el teclado.
import { keyboardVisual, midisOf, playFn, toQuiz, visualNode } from "@saul-music/chord-core";
import { buildNotesQuiz } from "@saul-music/instruments";
import { forInstrument, instrumentId, mountChoiceQuiz } from "@saul-music/lo-kit";
import { makeInstrumentQuestion } from "./theory.js";

export * from "./theory.js";

const demo = {
  visual: keyboardVisual("C", "7"),
  caption: "C7 es C mayor (C E G) más una nota: la 7ª menor, Bb. Con ella el acorde suena inquieto y pide ir a otro.",
  play: { label: "▶ Oír C7", chords: [midisOf("C", "7")] },
};

export const mount = (container, ctx) => {
  const inst = instrumentId(ctx.instrument);
  const { metadata, sampler, sfx, cover, next } = ctx;
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst), sampler, sfx, cover, next, className: `lo-sevenths lo-sevenths--${inst}`,
    makeQuestion: (rng) => {
      const q = makeInstrumentQuestion(rng, inst);
      return q.type === "arm" ? buildNotesQuiz(q, sampler) : toQuiz(q);
    },
    demo: ({ sampler: s }) => ({ node: visualNode(demo.visual), caption: demo.caption, onReplay: () => playFn(demo.play)(s), replayLabel: demo.play.label }),
  });
};
