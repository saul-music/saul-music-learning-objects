import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { CHORDS, BANKS, armChord, notesOf } from "../src/theory.js";

describe("Avanzado: bancos", () => {
  it("las notas de los acordes", () => {
    expect(notesOf("G", "7(b9)")).toEqual(["G", "B", "D", "F", "Ab"]);
    expect(notesOf("C", "13sus4")).toEqual(["C", "F", "G", "Bb", "A"]);
    expect(notesOf("A", "m11")).toEqual(["A", "C", "E", "G", "B", "D"]);
  });
  it("cada acorde arma notas ajenas a la 5ª y con tantos grados como notas", () => {
    for (const suffix of Object.keys(CHORDS)) for (const inst of ["guitar", "keyboard", "bass"]) {
      const q = armChord(seeded(3), suffix, inst, { bassGuide: true });
      expect(q.notes.length).toBe(q.degrees.length);
      expect(q.midis.length).toBe(q.notes.length);
      expect(q.explain).toContain(q.name);
      if (inst === "bass") expect(q.notes.length).toBeLessThanOrEqual(3);
    }
  });
  for (const [n, bank] of Object.entries(BANKS)) {
    it(`lección ${n}: preguntas coherentes de elegir y de armar`, () => {
      const rng = seeded(11);
      const seen = new Set();
      for (let i = 0; i < 400; i++) { const q = bank(rng, "guitar"); seen.add(q.type); }
      expect(seen.has("arm")).toBe(true);
      expect(seen.size).toBeGreaterThanOrEqual(2);
      checkQuestions((r) => { let q; do q = bank(r, "guitar"); while (q.type === "arm"); return q; });
    });
  }
});
