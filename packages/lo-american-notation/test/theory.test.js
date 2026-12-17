import { describe, expect, it } from "vitest";
import { isNote } from "@saul-music/instruments";
import { FIND_FRETS, findQuestion, makeQuestion, midiOf, nextLetterQuestion, placesOf, SHOW_FRETS, toLetterQuestion, toSpokenQuestion } from "../src/theory.js";

const INSTRUMENTS = ["guitar", "keyboard", "bass"];

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);

describe("Do es C", () => {
  it("de letra a nombre: la respuesta es el nombre latino", () => {
    const rng = seeded(1);
    for (let i = 0; i < 300; i++) {
      const q = toSpokenQuestion(rng);
      expect(q.choices).toHaveLength(4);
      expect(q.explain).toContain(q.choices[q.correct]);
    }
  });

  it("de nombre a letra: la respuesta es la letra", () => {
    const rng = seeded(2);
    for (let i = 0; i < 300; i++) {
      const q = toLetterQuestion(rng);
      expect(q.choices[q.correct]).toBe(q.name);
    }
  });

  it("el alfabeto musical da la vuelta: después de G viene A y antes de A viene G", () => {
    let found = { forward: false, backward: false };
    const rng = seeded(3);
    for (let i = 0; i < 500; i++) {
      const q = nextLetterQuestion(rng);
      if (q.name === "G" && q.forward) { expect(q.answer).toBe("A"); found.forward = true; }
      if (q.name === "A" && !q.forward) { expect(q.answer).toBe("G"); found.backward = true; }
    }
    expect(found).toEqual({ forward: true, backward: true });
  });

  it("encuentra la nota: pide una natural y está en el tramo de cada instrumento", () => {
    for (const inst of INSTRUMENTS) {
      const rng = seeded(5);
      for (let i = 0; i < 200; i++) {
        const q = findQuestion(rng, inst);
        expect(q.name, inst).toMatch(/^[A-G]$/);
        expect(q.places.length, `${inst}: ${q.name}`).toBeGreaterThan(0);
        for (const p of q.places) expect(isNote(q.name, p.midi), `${inst}: ${q.name}`).toBe(true);
        if (inst !== "keyboard") for (const p of q.places) expect(p.fret >= FIND_FRETS[0] && p.fret <= FIND_FRETS[1]).toBe(true);
      }
    }
    // En la guitarra, C está en la 5ª cuerda traste 3 y en la 2ª traste 1; en el bajo, solo en la 3ª traste 3.
    expect(placesOf("C", "guitar").map((p) => [p.string, p.fret]).sort()).toEqual([[2, 1], [5, 3]]);
    expect(placesOf("C", "bass").map((p) => [p.string, p.fret])).toEqual([[3, 3]]);
    expect(placesOf("C", "keyboard")).toEqual([{ midi: 60 }]);
  });

  it("toda nota de las preguntas de letra se puede marcar en el instrumento (trastes 0 a 4)", () => {
    const rng = seeded(6);
    for (let i = 0; i < 300; i++) {
      const q = rng() < 0.5 ? toSpokenQuestion(rng) : toLetterQuestion(rng);
      for (const inst of ["guitar", "bass"]) expect(placesOf(q.name, inst, SHOW_FRETS).length, `${inst}: ${q.name}`).toBeGreaterThan(0);
    }
  });

  it("reparte las preguntas: encontrar la nota, letra a nombre, nombre a letra y el orden", () => {
    const rng = seeded(7);
    const count = {};
    for (let i = 0; i < 1000; i++) {
      const t = makeQuestion(rng, "bass").type;
      count[t] = (count[t] ?? 0) + 1;
    }
    expect(Object.keys(count).sort()).toEqual(["find", "nextLetter", "toLetter", "toSpoken"]);
    expect(count.find).toBeGreaterThan(330);
    expect(count.find).toBeLessThan(470);
  });

  it("toda nota del juego cabe en la octava del teclado (C4 a B4)", () => {
    const rng = seeded(4);
    for (let i = 0; i < 300; i++) {
      const q = makeQuestion(rng);
      const m = midiOf(q.name);
      expect(m).toBeGreaterThanOrEqual(60);
      expect(m).toBeLessThanOrEqual(71);
    }
  });
});
