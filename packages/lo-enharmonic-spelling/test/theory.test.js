import { describe, expect, it } from "vitest";
import { chroma, pitchClass } from "@saul-music/instruments";
import { BLACK_KEYS, findQuestion, FRETS, KEYS, makeQuestion, NAMES, placesOf, sameSound, twinOf, twinQuestion } from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };
const INSTRUMENTS = ["guitar", "bass", "keyboard"];
const RARE = ["E#", "B#", "Cb", "Fb"];

describe("Enarmonía: mismo sonido, otro nombre", () => {
  it("cada tecla negra tiene un nombre con sostenido y otro con bemol, del mismo sonido", () => {
    expect(NAMES).toHaveLength(10);
    for (const [sharp, flat] of BLACK_KEYS) {
      expect(sharp.endsWith("#") && flat.endsWith("b")).toBe(true);
      expect(sameSound(sharp, flat)).toBe(true);
      expect(twinOf(sharp)).toBe(flat);
      expect(twinOf(flat)).toBe(sharp);
    }
  });

  for (const instrument of INSTRUMENTS) {
    it(`${instrument}: los diez nombres se encuentran en el tramo, y los dos de una tecla caen en el mismo lugar`, () => {
      for (const [sharp, flat] of BLACK_KEYS) {
        const a = placesOf(sharp, instrument);
        expect(a.length).toBeGreaterThan(0);
        expect(placesOf(flat, instrument)).toEqual(a);
        for (const p of a) {
          expect(chroma(p.midi)).toBe(pitchClass(sharp));
          if (p.string) expect(p.fret >= FRETS[0] && p.fret <= FRETS[1]).toBe(true);
          else expect(p.midi >= KEYS[0] && p.midi <= KEYS[1]).toBe(true);
        }
      }
    });

    it(`${instrument}: el juego nunca pregunta por E#, B#, Cb ni Fb`, () => {
      repeat(600, 1, (rng) => {
        const q = makeQuestion(rng, instrument);
        expect(NAMES).toContain(q.name);
        if (q.choices) for (const c of q.choices) expect(RARE).not.toContain(c);
        expect(q.places.length).toBeGreaterThan(0);
      });
    });
  }

  it("«toca Eb» acepta el lugar de D#", () => {
    repeat(200, 2, (rng) => {
      const q = findQuestion(rng, "guitar");
      expect(q.twin).toBe(twinOf(q.name));
      expect(q.explain).toContain(q.twin);
    });
  });

  it("el otro nombre es la única alternativa con ese sonido", () => {
    repeat(600, 3, (rng) => {
      const q = twinQuestion(rng, "bass");
      expect(q.choices).toHaveLength(4);
      expect(q.choices[q.correct]).toBe(q.answer);
      expect(q.choices.filter((c) => sameSound(c, q.name))).toEqual([q.answer]);
    });
  });

  it("mitad y mitad: tocar y nombrar", () => {
    const n = { find: 0, twin: 0 };
    repeat(1000, 4, (rng) => { n[makeQuestion(rng, "keyboard").type] += 1; });
    expect(n.find).toBeGreaterThan(420);
    expect(n.twin).toBeGreaterThan(420);
  });
});
