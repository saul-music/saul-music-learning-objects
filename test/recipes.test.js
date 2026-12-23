// La prueba de curso (O58): cada juego de las 30 lecciones declara en su metadata qué tipos de pregunta evalúan su lección.
// Aquí se comprueba contra los generadores reales, en los tres instrumentos, que cada tipo existe, que siempre salen 2 preguntas
// de tipos distintos sin aflojar la receta, y que toda pregunta que solo se responde escuchando conserva su sonido.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LISTEN_KINDS, PER_LESSON, pickTestQuestion, slotsOf, TEST_STAGES } from "../packages/lo-kit/src/test-mode.js";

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
const INSTRUMENTS = ["guitar", "keyboard", "bass"];
const inEach = (name, make) => INSTRUMENTS.map((inst) => [`${name} (${inst})`, `${name}/metadata.json`, (rng, at) => make(rng, inst, at)]);
const GAMES = [
  ...inEach("lo-american-notation", american.makeQuestion),
  ...inEach("lo-intervals", intervals.makeQuestion),
  ...inEach("lo-enharmonic-spelling", enharmonic.makeQuestion),
  ...inEach("lo-fretboard-notes", fretboard.makeQuestion),
  ...inEach("lo-arpeggios", arpeggios.makeQuestion),
  ...inEach("lo-major-minor-ear", ear.makeQuestion),
  ...inEach("lo-chord-shapes", shapes.makeQuestion),
  ...inEach("lo-power-chords", power.makeQuestion),
  ...inEach("lo-dim-aug", dimaug.makeQuestion),
  ...inEach("lo-read-bars", bars.makeQuestion),
  ...inEach("lo-barre-chords", barre.makeQuestion),
  ...inEach("lo-sevenths", sevenths.makeInstrumentQuestion),
  ...inEach("lo-maj7-sixths", maj7.makeInstrumentQuestion),
  ...inEach("lo-slash-chords", slash.makeInstrumentQuestion),
  ["lo-passing-chords", "metadata.json", (rng, at) => passing.makeQuestion(rng, at)],
  ["lo-sus-add9", "metadata.json", (rng, at) => sus.makeQuestion(rng, at)],
  ["lo-ninths", "metadata.json", (rng, at) => ninths.makeQuestion(rng, at)],
  ["lo-tensions", "metadata.json", (rng, at) => tensions.makeQuestion(rng, at)],
  ["lo-tonality", "metadata.json", (rng, at) => tonality.makeQuestion(rng, at)],
  ["lo-study-song", "metadata.json", (rng, at) => study.makeQuestion(rng, at)],
  ...Object.keys(adv).flatMap((n) => INSTRUMENTS.map((inst) => [`lo-advanced-${n} (${inst})`, `lo-advanced/metadata/${n}.json`, (rng) => adv[n](rng, inst)])),
].map(([name, file, make]) => {
  const dir = name.replace(/ \(.*\)$/, "").replace(/^(lo-advanced)-\d+$/, "$1");
  return { name, make, file: file.includes("/") ? file : `${dir}/${file}` };
});

/** Huella de una pregunta de teoría (datos puros): lo que cambia entre dos preguntas distintas, sin el orden de las alternativas. */
const dataSignature = (q) => {
  const { choices, correct, answer, ...rest } = q;
  return JSON.stringify([rest, (choices ?? []).map((c) => (typeof c === "string" ? c : c?.text ?? c)).sort(), answer ?? null]);
};

/** Las 2 preguntas de una lección, como las saca `mountCourseTest`. */
function pareja(make, test, seed) {
  const rng = seeded(seed);
  const slots = slotsOf(test);
  const seen = new Set();
  // Las firmas se calculan sobre los datos de la pregunta, que aquí no traen `kind`: se pasa el tipo como `kind`.
  return TEST_STAGES.map((at) => pickTestQuestion({ make: (r, a) => { const t = make(r, a); return { ...t, kind: t.type, ask: dataSignature(t) }; }, rng, at, slots, seen }));
}

describe.each(GAMES)("prueba de $name", ({ name, make, file }) => {
  const test = meta(file).test;
  const samples = (() => {
    const rng = seeded(11);
    return Array.from({ length: 600 }, (_, i) => make(rng, { round: 1 + (i % 10), rounds: 10 }));
  })();

  it("el juego genera todos los tipos que pide su receta", () => {
    expect(test, `${file} sin test`).toBeTruthy();
    const seen = new Set(samples.map((q) => q.type));
    for (const slot of slotsOf(test)) {
      expect([...slot.kinds].some((k) => seen.has(k)), `${name}: «${slot.id}» no sale (salen ${[...seen].join(", ")})`).toBe(true);
    }
  });

  it("siempre da 2 preguntas distintas, de tipos distintos si los hay", () => {
    const types = Math.min(PER_LESSON, Object.keys(test.recipe).length);
    for (let seed = 1; seed <= 40; seed++) {
      const drawn = pareja(make, test, seed);
      expect(drawn.every((d) => d.exact), `semilla ${seed}: ${drawn.map((d) => d.q.kind)}`).toBe(true);
      expect(new Set(drawn.map((d) => d.slot.id)).size, `semilla ${seed}`).toBe(types);
    }
  });

  it("una pregunta que suena sin mostrar nada está entre las que conservan su sonido", () => {
    for (const q of samples) {
      const onlySound = (q.autoplay && !q.visual) || /de oído|escucha/i.test(`${q.eyebrow ?? ""} ${q.ask ?? ""}`);
      if (onlySound) expect(LISTEN_KINDS.has(q.type), `${name}: ${q.type}`).toBe(true);
    }
  });
});
