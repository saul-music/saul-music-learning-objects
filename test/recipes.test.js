// Las recetas de la prueba (C95): cada juego de las 30 lecciones declara en su metadata cuántas preguntas de cada tipo pide.
// Aquí se comprueba contra los generadores reales que la receta suma 10, que cada tipo existe y que se puede armar una partida
// completa sin tener que aflojar la receta ni repetir preguntas.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickTestQuestion, recipeTotal, slotsOf } from "../packages/lo-kit/src/test-mode.js";

import * as american from "../packages/lo-american-notation/src/theory.js";
import * as intervals from "../packages/lo-intervals/src/theory.js";
import * as enharmonic from "../packages/lo-enharmonic-spelling/src/theory.js";
import * as fretboard from "../packages/lo-fretboard-notes/src/theory.js";
import * as arpeggios from "../packages/lo-arpeggios/src/theory.js";
import * as ear from "../packages/lo-major-minor-ear/src/theory.js";
import * as shapes from "../packages/lo-chord-shapes/src/theory.js";
import * as power from "../packages/lo-power-chords/src/theory.js";
import * as dimaug from "../packages/lo-dim-aug/src/theory.js";
import * as bars from "../packages/lo-read-bars/src/theory.js";
import * as barre from "../packages/lo-barre-chords/src/theory.js";
import * as sevenths from "../packages/lo-sevenths/src/theory.js";
import * as maj7 from "../packages/lo-maj7-sixths/src/theory.js";
import * as slash from "../packages/lo-slash-chords/src/theory.js";
import * as passing from "../packages/lo-passing-chords/src/theory.js";
import * as sus from "../packages/lo-sus-add9/src/theory.js";
import * as ninths from "../packages/lo-ninths/src/theory.js";
import * as tensions from "../packages/lo-tensions/src/theory.js";
import * as tonality from "../packages/lo-tonality/src/theory.js";
import * as study from "../packages/lo-study-song/src/theory.js";
import * as advTheory from "../packages/lo-advanced/src/theory.js";
import * as advBanks from "../packages/lo-advanced/src/banks2.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const meta = (path) => JSON.parse(readFileSync(new URL(`../packages/${path}`, import.meta.url), "utf8"));

// Cada juego: de dónde sale su metadata y cómo se llama a su generador (como lo hace su `index.js`).
const adv = { 1: advBanks.bankL1, 2: advBanks.bankL2, ...advTheory.BANKS3, 4: advBanks.bankL4, 7: advBanks.bankL7, 8: advBanks.bankL8, 9: advBanks.bankL9, 10: advBanks.bankL10 };
const GAMES = [
  ["lo-american-notation", "metadata.json", (rng) => american.makeQuestion(rng, "guitar")],
  ["lo-intervals", "metadata.json", (rng) => intervals.makeQuestion(rng, "guitar")],
  ["lo-enharmonic-spelling", "metadata.json", (rng) => enharmonic.makeQuestion(rng, "guitar")],
  ["lo-fretboard-notes", "metadata.json", (rng, at) => fretboard.makeQuestion(rng, "guitar", at)],
  ["lo-fretboard-notes (teclado)", "lo-fretboard-notes/metadata.json", (rng, at) => fretboard.makeQuestion(rng, "keyboard", at)],
  ["lo-arpeggios", "metadata.json", (rng, at) => arpeggios.makeQuestion(rng, "guitar", at)],
  ["lo-major-minor-ear", "metadata.json", (rng, at) => ear.makeQuestion(rng, "guitar", at)],
  ["lo-chord-shapes", "metadata.json", (rng, at) => shapes.makeQuestion(rng, "guitar", at)],
  ["lo-power-chords", "metadata.json", (rng) => power.makeQuestion(rng, "guitar")],
  ["lo-dim-aug", "metadata.json", (rng, at) => dimaug.makeQuestion(rng, "guitar", at)],
  ["lo-read-bars", "metadata.json", (rng, at) => bars.makeQuestion(rng, "guitar", at)],
  ["lo-barre-chords", "metadata.json", (rng) => barre.makeQuestion(rng, "guitar")],
  ["lo-sevenths", "metadata.json", (rng) => sevenths.makeInstrumentQuestion(rng, "guitar")],
  ["lo-maj7-sixths", "metadata.json", (rng) => maj7.makeInstrumentQuestion(rng, "guitar")],
  ["lo-slash-chords", "metadata.json", (rng) => slash.makeInstrumentQuestion(rng, "guitar")],
  ["lo-passing-chords", "metadata.json", (rng, at) => passing.makeQuestion(rng, at)],
  ["lo-sus-add9", "metadata.json", (rng, at) => sus.makeQuestion(rng, at)],
  ["lo-ninths", "metadata.json", (rng, at) => ninths.makeQuestion(rng, at)],
  ["lo-tensions", "metadata.json", (rng, at) => tensions.makeQuestion(rng, at)],
  ["lo-tonality", "metadata.json", (rng, at) => tonality.makeQuestion(rng, at)],
  ["lo-study-song", "metadata.json", (rng, at) => study.makeQuestion(rng, at)],
  ...Object.keys(adv).map((n) => [`lo-advanced-${n}`, `lo-advanced/metadata/${n}.json`, (rng) => adv[n](rng, "guitar")]),
].map(([name, file, make]) => {
  const dir = name.replace(/ \(.*\)$/, "").replace(/^(lo-advanced)-\d+$/, "$1");
  return { name, make, file: file.includes("/") ? file : `${dir}/${file}` };
});

/** Huella de una pregunta de teoría (datos puros): lo que cambia entre dos preguntas distintas, sin el orden de las alternativas. */
const dataSignature = (q) => {
  const { choices, correct, answer, ...rest } = q;
  return JSON.stringify([rest, (choices ?? []).map((c) => (typeof c === "string" ? c : c?.text ?? c)).sort(), answer ?? null]);
};

function partida(make, test, seed) {
  const rng = seeded(seed);
  const slots = slotsOf(test);
  const seen = new Set();
  const kinds = [];
  let loose = 0;
  for (let round = 1; round <= 10; round++) {
    const at = { round, rounds: 10 };
    // Las firmas se calculan sobre los datos de la pregunta, que aquí no traen `kind`: se pasa el tipo como `kind`.
    const { exact, slot, q } = pickTestQuestion({ make: (r, a) => { const t = make(r, a); return { ...t, kind: t.type, ask: dataSignature(t) }; }, rng, at, slots, seen });
    kinds.push(slot?.id ?? `(${q.kind})`);
    if (!exact) loose += 1;
  }
  return { kinds, loose };
}

describe.each(GAMES)("receta de $name", ({ name, make, file }) => {
  const test = meta(file).test;

  it("declara una receta que suma 10", () => {
    expect(test, `${file} sin test`).toBeTruthy();
    expect(recipeTotal(test)).toBe(10);
  });

  it("todos sus tipos los genera el juego", () => {
    const seen = new Set();
    const rng = seeded(11);
    for (let i = 0; i < 1500; i++) {
      const t = make(rng, { round: 1 + (i % 10), rounds: 10 });
      seen.add(t.type);
    }
    for (const slot of slotsOf(test)) {
      expect([...slot.kinds].some((k) => seen.has(k)), `${name}: «${slot.id}» no sale (salen ${[...seen].join(", ")})`).toBe(true);
    }
  });

  it("arma la partida completa con las cantidades de la receta, sin repetir ni aflojar", () => {
    const want = Object.fromEntries(Object.entries(test.recipe));
    for (let seed = 1; seed <= 25; seed++) {
      const { kinds, loose } = partida(make, test, seed);
      const got = {};
      kinds.forEach((k) => { got[k] = (got[k] ?? 0) + 1; });
      expect(got, `semilla ${seed}`).toEqual(want);
      expect(loose, `semilla ${seed}: preguntas que hubo que repetir o aflojar`).toBe(0);
    }
  });
});
