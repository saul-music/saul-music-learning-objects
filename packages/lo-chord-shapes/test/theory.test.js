import { describe, expect, it } from "vitest";
import { Note } from "tonal";
import { chordNotes, makeQuestion, QUALITIES, ROOTS, shapeMidis, shapesOf, stringNoteQuestion } from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };

describe("Manos de acorde", () => {
  it("cada forma de chords-db suena solo con notas de su acorde", () => {
    for (const r of ROOTS) for (const q of QUALITIES) for (const shape of shapesOf(r, q)) {
      const chromas = new Set(chordNotes(r, q).map((n) => Note.chroma(n)));
      for (const m of shapeMidis(shape)) expect(chromas.has(m % 12)).toBe(true);
    }
  });

  it("C#7 se escribe con E# (las notas raras aparecen en los acordes)", () => {
    expect(chordNotes("C#", "7")).toEqual(["C#", "E#", "G#", "B"]);
  });

  it("las alternativas tienen la respuesta, sin repetir", () => {
    repeat(600, 1, (rng) => {
      const q = makeQuestion(rng);
      const texts = q.choices.map((c) => (typeof c === "string" ? c : c.symbol));
      expect(new Set(texts).size).toBe(texts.length);
      expect(texts[q.correct]).toBe(q.answer);
    });
  });

  it("la nota de la cuerda marcada es una nota del acorde y ninguna alternativa suena igual", () => {
    repeat(400, 2, (rng) => {
      const q = stringNoteQuestion(rng);
      expect(chordNotes(q.root, q.quality)).toContain(q.answer);
      const same = q.choices.filter((c) => Note.chroma(c) === Note.chroma(q.answer));
      expect(same).toHaveLength(1);
    });
  });
});

describe("con el instrumento (O30)", async () => {
  const { bassPlaces, figureMidis, keyMidis, makeQuestion, chordNotes } = await import("../src/theory.js");
  const pcsOf = (midis) => [...new Set(midis.map((m) => m % 12))].sort((a, b) => a - b);
  const chordPcs = (q) => pcsOf(chordNotes(q.root, q.quality).map((n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n.match(/#/g) ?? []).length - (n.slice(1).match(/b/g) ?? []).length + 12));

  it("teclado: las teclas suenan exactamente las notas del acorde, con la raíz abajo entre C3 y B3", () => {
    expect(keyMidis("C", "major")).toEqual([48, 52, 55]);
    expect(keyMidis("B", "7")).toEqual([59, 63, 66, 69]);
    for (let i = 0; i < 60; i++) {
      const q = makeQuestion(Math.random, "keyboard");
      expect(q.instrument).toBe("keyboard");
      expect(q.keys[0]).toBeGreaterThanOrEqual(48);
      expect(q.keys[0]).toBeLessThanOrEqual(59);
      expect(pcsOf(q.keys)).toEqual(chordPcs(q));
      expect(q.choices[q.correct]?.symbol ?? q.choices[q.correct]).toBe(q.answer);
    }
  });

  it("bajo: el arpegio suena las notas del acorde, con la raíz en la 4ª o la 3ª cuerda", () => {
    for (const root of ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]) {
      const places = bassPlaces(root);
      expect(places.length).toBeGreaterThan(0);
      for (const p of places) expect(p.fret).toBeGreaterThanOrEqual(2), expect(p.fret).toBeLessThanOrEqual(9);
    }
    for (let i = 0; i < 60; i++) {
      const q = makeQuestion(Math.random, "bass");
      expect([4, 3]).toContain(q.dots[0].string);
      expect(pcsOf(figureMidis(q))).toEqual(chordPcs(q));
      if (q.type === "stringNote") expect(q.dots.some((d) => d.string === q.mark.string && d.fret === q.mark.fret)).toBe(true);
    }
  });

  it("guitarra sigue igual sin instrumento", () => {
    const q = makeQuestion(Math.random);
    expect(q.instrument).toBe("guitar");
    expect(q.shape).toBeTruthy();
  });
});
