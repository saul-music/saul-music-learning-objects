import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { notesOf } from "@saul-music/chord-core/theory";
import { armQuestion, makeInstrumentQuestion, makeQuestion } from "../src/theory.js";

describe("maj7 y acordes de 6", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["build", "identify", "difference", "twin", "distance", "ear"] });
  });
  it("maj7 suma la 7ª mayor y C6 tiene las notas de Am7", () => {
    expect(notesOf("C", "maj7")).toEqual(["C", "E", "G", "B"]);
    expect(notesOf("C", "6").slice().sort()).toEqual(notesOf("A", "m7").slice().sort());
    expect(notesOf("A", "m6")).toEqual(["A", "C", "E", "F#"]);
  });
});

describe("maj7 y 6 en tu instrumento (O51)", () => {
  it("armar: cuatro notas, con la 7ª mayor o la 6ª", () => {
    const seen = new Set();
    for (const inst of ["guitar", "keyboard", "bass"]) {
      for (let i = 0; i < 100; i++) {
        const q = armQuestion(Math.random, inst);
        seen.add(q.suffix);
        expect(q.notes).toHaveLength(4);
        expect(q.degrees).toHaveLength(4);
        expect(q.explain).toContain(q.notes[3]);
      }
    }
    expect([...seen].sort()).toEqual(["6", "m6", "maj7"]);
  });
  it("con instrumento salen preguntas de armar y de teoría", () => {
    const types = new Set();
    for (let i = 0; i < 300; i++) types.add(makeInstrumentQuestion(Math.random, "bass").type);
    expect(types.has("arm")).toBe(true);
    expect(types.has("twin")).toBe(true);
  });
});
