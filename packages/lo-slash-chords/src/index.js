// OA «Acordes con bajo»: el juego usa la pieza compartida de la ruta Intermedio (chord-core). Con el instrumento (O53), 4 de cada 10
// preguntas se arman tocando las notas del acorde en la guitarra, el bajo o el teclado.
import { midisOf, playFn, toQuiz, visualNode } from "@saul-music/chord-core";
import { buildNotesQuiz } from "@saul-music/instruments";
import { forInstrument, instrumentId, mountChoiceQuiz } from "@saul-music/lo-kit";
import { makeInstrumentQuestion } from "./theory.js";

export * from "./theory.js";

const demo = {
  visual: { kind: "text", lines: ["G/B se lee «G sobre B»", "Notas: G – B – D · bajo: B"] },
  caption: "El acorde es G (G B D) y la nota más grave es B, su 3ª. Las notas de arriba no cambian.",
  play: { label: "▶ Oír G y G/B", chords: [midisOf("G", ""), midisOf("G", "", { bass: "B" })], gap: 1.5 },
};

export const mount = (container, ctx) => {
  const inst = instrumentId(ctx.instrument);
  const { metadata, sampler, sfx, cover, next } = ctx;
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst), sampler, sfx, cover, next, className: `lo-slash-chords lo-slash-chords--${inst}`,
    makeQuestion: (rng) => {
      const q = makeInstrumentQuestion(rng, inst);
      return q.type === "arm" ? buildNotesQuiz(q, sampler) : toQuiz(q);
    },
    demo: ({ sampler: s }) => ({ node: visualNode(demo.visual), caption: demo.caption, onReplay: () => playFn(demo.play)(s), replayLabel: demo.play.label }),
  });
};
