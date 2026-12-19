import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { notesOf } from "@saul-music/chord-core/theory";
import { judgeNotes, pitchClass } from "@saul-music/instruments";
import { ARM, armQuestion, makeInstrumentQuestion, makeQuestion } from "../src/theory.js";

describe("Tensiones", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["build", "identify", "degree", "alter"] });
  });
  it("las alteradas suben o bajan medio tono la tensión", () => {
    expect(notesOf("C", "7(b9)")).toEqual(["C", "E", "G", "Bb", "Db"]);
    expect(notesOf("C", "7(#9)")).toEqual(["C", "E", "G", "Bb", "D#"]);
    expect(notesOf("C", "7(b13)")).toEqual(["C", "E", "G", "Bb", "Ab"]);
    expect(notesOf("C", "maj7#11")).toEqual(["C", "E", "G", "B", "F#"]);
  });
});

describe("Tensiones en tu instrumento (O55)", () => {
  it("armar: pide las notas sin la 5ª y el resto queda como omitible", () => {
    const seen = new Set();
    const rng = seeded(7);
    for (let i = 0; i < 400; i++) {
      const q = armQuestion(rng, "guitar");
      seen.add(q.suffix);
      expect(q.notes).toHaveLength(q.degrees.length);
      expect([...q.notes, ...q.optional.map((o) => o.note)].sort()).toEqual([...notesOf(q.root, q.suffix)].sort());
      expect(q.optional.map((o) => o.degree)).toContain("5ª");
      expect(q.notes.join("")).not.toMatch(/##|bb/);
    }
    expect([...seen].sort()).toEqual(Object.keys(ARM).sort());
  });
  it("la 5ª se acepta como omitible y una nota ajena falla", () => {
    const t = { notes: ["C", "E", "Bb", "D"], optional: [{ note: "G", degree: "5ª" }] };
    expect(judgeNotes(t, [], { midi: 48 + pitchClass("G") })).toBe("optional");
    expect(judgeNotes(t, [], { midi: 48 + pitchClass("F") })).toBe("wrong");
    expect(judgeNotes(t, [], { midi: 48 })).toBe("right");
  });
  it("con instrumento salen preguntas de armar y de teoría", () => {
    const rng = seeded(3);
    const types = new Set();
    for (let i = 0; i < 300; i++) types.add(makeInstrumentQuestion(rng, "bass").type);
    expect([...types].sort()).toEqual(["alter", "arm", "build", "degree", "identify"]);
  });
});
