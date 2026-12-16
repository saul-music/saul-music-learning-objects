import { describe, expect, it } from "vitest";
import {
  chromaticSteps,
  countQuestion,
  EAR,
  earQuestion,
  FRETS,
  INTERVALS,
  KEYS,
  makeQuestion,
  placesIn,
  stepQuestion,
} from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };
const INSTRUMENTS = ["guitar", "bass", "keyboard"];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const pc = (m) => ((m % 12) + 12) % 12;
const inTramo = (p) => (p.string ? p.fret >= FRETS[0] && p.fret <= FRETS[1] : p.midi >= KEYS[0] && p.midi <= KEYS[1]);

describe("Ladrillos de la armonía", () => {
  it("solo usa las seis distancias de la lección", () => {
    expect(INTERVALS.map((i) => i.semis)).toEqual([1, 2, 3, 4, 7, 12]);
    expect(EAR.map((i) => i.name)).toEqual(["3ª menor", "3ª mayor", "5ª justa", "octava"]);
  });

  it("cuenta los pasos cromáticos subiendo y bajando", () => {
    expect(chromaticSteps(57, 61)).toEqual(["A", "A#", "B", "C", "C#"]);
    expect(chromaticSteps(69, 67)).toEqual(["A", "G#", "G"]);
  });

  for (const instrument of INSTRUMENTS) {
    it(`${instrument}: tocar medio tono o un tono, siempre dentro del tramo`, () => {
      repeat(400, 2, (rng) => {
        const q = stepQuestion(rng, instrument);
        expect(NATURAL).toContain(pc(q.start.midi));
        expect(inTramo(q.start)).toBe(true);
        expect(q.target - q.start.midi).toBe(q.up ? q.semis : -q.semis);
        expect(q.answers.length).toBeGreaterThan(0);
        for (const p of q.answers) { expect(p.midi).toBe(q.target); expect(inTramo(p)).toBe(true); }
        // En el mástil siempre hay una respuesta en la misma cuerda: el traste vecino.
        if (q.start.string) expect(q.answers.some((p) => p.string === q.start.string)).toBe(true);
        if (q.from === "E" && q.up && q.semis === 1) expect(q.to).toBe("F");
        if (q.from === "C" && !q.up && q.semis === 1) expect(q.to).toBe("B");
      });
    });

    it(`${instrument}: contar medios tonos entre dos notas del tramo`, () => {
      repeat(400, 3, (rng) => {
        const q = countQuestion(rng, instrument);
        expect(q.choices).toHaveLength(4);
        expect(q.choices[q.correct]).toBe(q.answer);
        expect(Number(q.answer)).toBe(q.end.midi - q.start.midi);
        expect(q.steps).toHaveLength(q.semis + 1);
        expect(inTramo(q.start) && inTramo(q.end)).toBe(true);
        if (q.start.string) expect(q.end.string).toBe(q.start.string);
      });
    });

    it(`${instrument}: el intervalo de oído, entre dos naturales del tramo`, () => {
      const seen = new Set();
      repeat(400, 4, (rng) => {
        const q = earQuestion(rng, instrument);
        seen.add(q.interval);
        expect(q.choices).toEqual(EAR.map((i) => i.name));
        expect(q.choices[q.correct]).toBe(q.answer);
        expect(q.end.midi - q.start.midi).toBe(q.semis);
        expect(NATURAL).toContain(pc(q.start.midi));
        expect(NATURAL).toContain(pc(q.end.midi));
        expect(inTramo(q.start) && inTramo(q.end)).toBe(true);
      });
      expect(seen.size).toBe(4);
    });
  }

  it("el tramo del teclado alcanza la octava y el del mástil, cinco medios tonos en una cuerda", () => {
    expect(placesIn("keyboard").map((p) => p.midi)).toEqual(Array.from({ length: 13 }, (_, i) => 60 + i));
    expect(placesIn("guitar")).toHaveLength(36);
    expect(placesIn("bass")).toHaveLength(24);
  });

  it("4 de cada 10 se tocan, 3 cuentan y 3 son de oído", () => {
    const n = { step: 0, count: 0, ear: 0 };
    repeat(1000, 5, (rng) => { n[makeQuestion(rng, "guitar").type] += 1; });
    expect(n.step).toBeGreaterThan(330);
    expect(n.step).toBeLessThan(470);
    expect(n.count).toBeGreaterThan(230);
    expect(n.ear).toBeGreaterThan(230);
  });
});
