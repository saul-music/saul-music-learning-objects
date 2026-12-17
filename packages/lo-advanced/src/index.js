// OA «Avanzado» (C93): un paquete con un juego por lección. `mountLesson(n)` devuelve el `mount` de la lección n.
import { toQuiz, visualNode } from "@saul-music/chord-core";
import { buildNotesQuiz } from "@saul-music/instruments";
import { forInstrument, instrumentId, mountChoiceQuiz } from "@saul-music/lo-kit";
import { BANKS3 } from "./theory.js";
import { bankL1, bankL2, bankL4, bankL7, bankL8, bankL9, bankL10 } from "./banks2.js";

export * from "./theory.js";
export * from "./banks2.js";
export const BANKS = { 1: bankL1, 2: bankL2, ...BANKS3, 4: bankL4, 7: bankL7, 8: bankL8, 9: bankL9, 10: bankL10 };

export const mountLesson = (n) => (container, ctx) => {
  const inst = instrumentId(ctx.instrument);
  const { metadata, sampler, sfx, cover, next } = ctx;
  const bank = BANKS[n];
  return mountChoiceQuiz(container, {
    metadata: forInstrument(metadata, inst), sampler, sfx, cover, next, className: `lo-advanced lo-advanced--${inst}`,
    makeQuestion: (rng) => {
      const q = bank(rng, inst);
      return q.type === "arm" ? buildNotesQuiz(q, sampler) : toQuiz(q);
    },
    demo: () => ({ node: visualNode({ kind: "text", lines: metadata.pedagogy.content.map((c) => c.text) }), caption: metadata.general.description }),
  });
};
