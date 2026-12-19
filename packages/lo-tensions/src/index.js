// OA «Tensiones»: el juego usa la pieza compartida de la ruta Intermedio (chord-core). Con el instrumento (O55), 4 de cada 10
// preguntas se arman tocando la raíz, la 3ª, la 7ª y la tensión en la guitarra, el bajo o el teclado.
import { midisOf, playFn, toQuiz, visualNode } from "@saul-music/chord-core";
import { buildNotesQuiz } from "@saul-music/instruments";
import { forInstrument, instrumentId, mountChoiceQuiz } from "@saul-music/lo-kit";
import { makeInstrumentQuestion } from "./theory.js";

export * from "./theory.js";

const demo = {
  visual: { kind: "text", lines: ["9 = la 2ª · 11 = la 4ª · 13 = la 6ª", "b9 y b13 bajan medio tono; #9 y #11 suben medio tono"] },
  caption: "Las tensiones son las notas por encima de la 7ª. Alteradas, suman más tensión antes de resolver.",
  play: { label: "▶ Oír C7 y C7(b9)", chords: [midisOf("C", "7"), midisOf("C", "7(b9)")], gap: 1.5 },
};

export const mount = (container, ctx) => {
  const inst = instrumentId(ctx.instrument);
  const { metadata, sampler, sfx, cover, next } = ctx;
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst), sampler, sfx, cover, next, className: `lo-tensions lo-tensions--${inst}`,
    makeQuestion: (rng) => {
      const q = makeInstrumentQuestion(rng, inst);
      return q.type === "arm" ? buildNotesQuiz(q, sampler) : toQuiz(q);
    },
    demo: ({ sampler: s }) => ({ node: visualNode(demo.visual), caption: demo.caption, onReplay: () => playFn(demo.play)(s), replayLabel: demo.play.label }),
  });
};
