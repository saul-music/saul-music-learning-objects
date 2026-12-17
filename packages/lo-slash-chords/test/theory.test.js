import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { armQuestion, makeInstrumentQuestion, makeQuestion } from "../src/theory.js";

describe("Acordes con bajo", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["bass", "degree", "identify", "line"] });
  });
  it("las preguntas de bajo dicen siempre una nota del acorde", () => {
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion(seeded(i + 1));
      if (q.type === "bass") expect(q.explain).toContain(q.answer);
      if (q.type === "line") expect(q.answer).toMatch(/^[A-G][b#]?m\/[A-G][b#]?$/);
    }
  });
});

describe("Acordes con bajo en tu instrumento (O53)", () => {
  it("armar: el bajo va primero y las tres notas del acorde están", () => {
    for (const inst of ["guitar", "keyboard", "bass"]) {
      for (let i = 0; i < 100; i++) {
        const q = armQuestion(Math.random, inst);
        expect(q.notes).toHaveLength(3);
        expect(q.notes[0]).toBe(q.first);
        expect(q.name.split("/")[1]).toBe(q.first);
        expect(q.degrees).toHaveLength(3);
        expect(q.degrees[0]).toMatch(/bajo/);
      }
    }
  });
  it("con instrumento salen preguntas de armar y de teoría", () => {
    const types = new Set();
    for (let i = 0; i < 300; i++) types.add(makeInstrumentQuestion(Math.random, "keyboard").type);
    expect(types.has("arm")).toBe(true);
    expect(types.has("line")).toBe(true);
  });
});
