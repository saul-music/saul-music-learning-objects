import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { CHORDS, armChord, notesOf } from "../src/theory.js";
import { BANKS, chordNotes, fieldOf } from "../src/index.js";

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
      if (["1", "3", "5", "6", "8"].includes(n)) expect(seen.has("arm")).toBe(true);
      else expect(seen.has("arm")).toBe(false);
      expect(seen.size).toBeGreaterThanOrEqual(n === "4" ? 1 : 2);
      checkQuestions((r) => { let q; do q = bank(r, "guitar"); while (q.type === "arm"); return q; });
    });
  }
  it("el campo armónico de C y la cadena menor", () => {
    expect(fieldOf("C").map((x) => x.name)).toEqual(["Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7b5"]);
    expect(fieldOf("G")[6].notes).toEqual(["F#", "A", "C", "E"]);
    expect(chordNotes("D", "m7b5")).toEqual(["D", "F", "Ab", "C"]);
  });
});

describe("L1: armar la escala", () => {
  it("se presenta como escala, no como acorde", async () => {
    const { armScale } = await import("../src/banks2.js");
    const { buildNotesQuiz } = await import("@saul-music/instruments");
    const q = armScale(() => 0.2);
    expect(q.eyebrow).toBe("Arma la escala");
    expect(q.first).toBeUndefined();
    const built = buildNotesQuiz(q);
    expect(built.eyebrow).toBe("Arma la escala");
    expect(built.ask).toMatch(/escala/);
    expect(built.bigKind).toBe("text");
  });
});
