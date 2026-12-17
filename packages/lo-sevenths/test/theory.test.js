import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { notesOf } from "@saul-music/chord-core/theory";
import { judgeNotes, missingNotes } from "@saul-music/instruments";
import { armQuestion, makeInstrumentQuestion, makeQuestion } from "../src/theory.js";

describe("Séptimas", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["build", "identify", "difference", "seventh", "resolve", "ear", "interval"] });
  });
  it("las séptimas: A7 = A C# E G y Am7 = A C E G", () => {
    expect(notesOf("A", "7")).toEqual(["A", "C#", "E", "G"]);
    expect(notesOf("A", "m7")).toEqual(["A", "C", "E", "G"]);
    expect(notesOf("C", "7")).toEqual(["C", "E", "G", "Bb"]);
  });
});

describe("Séptimas en tu instrumento (O50)", () => {
  it("armar: las notas del acorde y su 7ª menor", () => {
    for (const inst of ["guitar", "keyboard", "bass"]) {
      for (let i = 0; i < 100; i++) {
        const q = armQuestion(Math.random, inst);
        expect(q.notes).toHaveLength(4);
        expect(q.degrees).toHaveLength(4);
        expect(q.midis.length).toBeGreaterThanOrEqual(4);
        expect(q.explain).toContain(q.notes[3]);
      }
    }
  });
  it("con instrumento salen preguntas de armar y de teoría", () => {
    const types = new Set();
    for (let i = 0; i < 300; i++) types.add(makeInstrumentQuestion(Math.random, "guitar").type);
    expect(types.has("arm")).toBe(true);
    expect(types.has("resolve")).toBe(true);
  });
  it("el juicio de un toque: nota del acorde, repetida o ajena", () => {
    const t = { notes: ["G", "B", "D", "F"] };
    expect(judgeNotes(t, [], { midi: 43 })).toBe("right"); // G
    expect(judgeNotes(t, [{ midi: 43 }], { midi: 55 })).toBe("again"); // G una octava arriba
    expect(judgeNotes(t, [], { midi: 44 })).toBe("wrong"); // G#
    expect(missingNotes(t, [{ midi: 43 }, { midi: 59 }]).join("")).toBe("DF");
  });
});
