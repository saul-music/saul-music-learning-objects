import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { notesOf } from "@saul-music/chord-core/theory";
import { CADENCES, cadenceQuestion, makeQuestion } from "../src/theory.js";

describe("Acordes de paso", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["build", "identify", "difference", "distance", "twin", "ear", "cadence"] });
  });
  it("7 de cada 10 preguntas son de dim7 o m7b5", () => {
    const rng = seeded(11);
    const qs = Array.from({ length: 4000 }, () => makeQuestion(rng));
    const share = qs.filter((q) => ["dim7", "m7b5"].includes(q.focus)).length / qs.length;
    expect(share).toBeGreaterThan(0.67);
    expect(share).toBeLessThan(0.73);
  });
  it("la cadencia no hace sonar la llegada antes de responder", () => {
    const q = cadenceQuestion(seeded(3));
    expect(q.play.chords).toHaveLength(2);
    expect(q.playAnswer.chords).toHaveLength(3);
    for (const [tonic, two, five] of CADENCES) {
      expect(notesOf(two, "m7b5").concat(notesOf(five, "7")).join()).not.toMatch(/bb|##/);
      expect(notesOf(tonic, "m")).toHaveLength(3);
    }
  });
  it("dim7 apila terceras menores, m7b5 baja la 5ª y aug la sube", () => {
    expect(notesOf("B", "dim7")).toEqual(["B", "D", "F", "Ab"]);
    expect(notesOf("B", "m7b5")).toEqual(["B", "D", "F", "A"]);
    expect(notesOf("C", "aug")).toEqual(["C", "E", "G#"]);
    expect(notesOf("A", "mmaj7")).toEqual(["A", "C", "E", "G#"]);
  });
});
