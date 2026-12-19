import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { notesOf } from "@saul-music/chord-core/theory";
import { makeQuestion } from "../src/theory.js";

describe("sus y add9", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["build", "identify", "difference", "replaced", "resolve", "compare", "ear"] });
  });
  it("sube por etapas: sus, después add9 y al final todo con 7sus4", () => {
    const rng = seeded(5);
    const text = (round) => Array.from({ length: 300 }, () => JSON.stringify(makeQuestion(rng, { round, rounds: 10 }))).join();
    for (const round of [1, 3]) expect(text(round)).not.toMatch(/add9/);
    for (const round of [4, 6]) expect(text(round)).not.toMatch(/sus4|7sus/);
    expect(text(7)).toMatch(/7sus4/);
    expect(text(10)).toMatch(/add9/);
    for (let round = 1; round <= 10; round++) checkQuestions((r) => makeQuestion(r, { round, rounds: 10 }), { n: 200 });
  });
  it("sus cambia la 3ª y add9 la conserva", () => {
    expect(notesOf("D", "sus2")).toEqual(["D", "E", "A"]);
    expect(notesOf("D", "sus4")).toEqual(["D", "G", "A"]);
    expect(notesOf("D", "add9")).toEqual(["D", "F#", "A", "E"]);
    expect(notesOf("G", "7sus4")).toEqual(["G", "C", "D", "F"]);
  });
});
