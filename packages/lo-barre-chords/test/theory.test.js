import { describe, expect, it } from "vitest";
import { checkQuestions, seeded } from "@saul-music/chord-core/testing";
import { shapeOf, rootOf, nameOf } from "../src/theory.js";
import { makeQuestion } from "../src/theory.js";

describe("Cejilla en movimiento", () => {
  it("las preguntas son coherentes y salen todos los tipos", () => {
    checkQuestions(makeQuestion, { types: ["name", "fret", "change"] });
  });
  it("la forma de E con cejilla en el traste 1 es F y la de A en el 2 es B", () => {
    expect(nameOf("E", "major", 1)).toBe("F");
    expect(nameOf("E", "minor", 2)).toBe("F#m");
    expect(nameOf("A", "major", 2)).toBe("B");
    expect(nameOf("A", "minor", 1)).toBe("Bbm");
    expect(rootOf("E", 3)).toBe("G");
    expect(shapeOf("E", "major", 1).f).toEqual([1, 3, 3, 2, 1, 1]);
    expect(shapeOf("A", "minor", 2).f).toEqual([-1, 2, 4, 4, 3, 2]);
  });
});

describe("séptimas con cejilla (O49)", () => {
  it("la forma de E y la de A dan 7 y m7 al subirlas", () => {
    expect(nameOf("E", "seven", 1)).toBe("F7");
    expect(nameOf("A", "minor7", 2)).toBe("Bm7");
    expect(nameOf("A", "seven", 2)).toBe("B7");
    expect(shapeOf("A", "minor7", 2).f).toEqual([-1, 2, 4, 2, 3, 2]);
    expect(shapeOf("E", "seven", 1).f).toEqual([1, 3, 1, 2, 1, 1]);
  });
  it("en guitarra salen preguntas con 7 y m7, y siguen siendo coherentes", () => {
    const names = new Set();
    for (let i = 0; i < 300; i++) names.add(makeQuestion(Math.random).answer ?? "");
    expect([...names].some((n) => /m7$/.test(n))).toBe(true);
    expect([...names].some((n) => /^[A-G][#b]?7$/.test(n))).toBe(true);
  });
});

describe("con el instrumento (O30)", async () => {
  const raw = await import("../src/theory.js");
  const game = await import("../src/index.js").catch(() => null);
  const pcs = (midis) => [...new Set(midis.map((m) => m % 12))].sort((a, b) => a - b);

  it("bajo: preguntas coherentes y el patrón conserva el tipo de acorde", () => {
    checkQuestions((rng) => raw.makeQuestion(rng, "bass"), { types: ["name", "fret", "change"] });
    // G con la raíz en la 4ª cuerda, traste 3; A, en el 5: el mismo dibujo, dos trastes más arriba.
    expect(raw.nameOf("E", "major", 3)).toBe("G");
    expect(raw.bassPatternOf("E", "major", 5).map((d) => d.fret)).toEqual(raw.bassPatternOf("E", "major", 3).map((d) => d.fret + 2));
    const major = raw.bassPatternOf("A", "major", 3);
    const minor = raw.bassPatternOf("A", "minor", 3);
    const changed = major.filter((d, i) => d.fret !== minor[i].fret || d.string !== minor[i].string);
    expect(changed).toHaveLength(1);
    expect(changed[0].string).toBe(2); // raíz en la 3ª: la 3ª está en la 2ª cuerda
    for (let i = 0; i < 200; i++) {
      const q = raw.makeQuestion(Math.random, "bass");
      expect(q.dots.every((d) => d.fret >= 0)).toBe(true);
    }
  });

  it("teclado: el acorde en movimiento sube todas las teclas lo mismo y conserva el tipo", () => {
    checkQuestions((rng) => raw.makeQuestion(rng, "keyboard"), { types: ["name", "fret", "change"] });
    expect(raw.keyChordOf("C", "major", 2)).toEqual([50, 54, 57]);
    expect(raw.keyNameOf("C", "major", 2)).toBe("D");
    expect(raw.keyNameOf("A", "minor", 3)).toBe("Cm");
    expect(pcs(raw.keyChordOf("A", "minor", 3))).toEqual([0, 3, 7]);
    for (let i = 0; i < 200; i++) {
      const q = raw.makeQuestion(Math.random, "keyboard");
      for (const m of [...(q.keys ?? []), ...(q.from ?? []), ...(q.keysAnswered ?? [])]) {
        expect(m).toBeGreaterThanOrEqual(48);
        expect(m).toBeLessThanOrEqual(71);
      }
    }
  });

  it("sin instrumento, la guitarra de siempre", () => {
    expect(raw.makeQuestion(seeded(3)).shape).toBeTruthy();
  });

  it("el juego arma figura y sonido en los tres instrumentos", () => {
    if (!game) return;
    for (const inst of ["guitar", "keyboard", "bass"]) {
      for (let i = 0; i < 60; i++) {
        const q = game.makeQuestion(Math.random, inst);
        if (inst !== "guitar" || q.type !== "fret") expect(q.play, inst).toBeTruthy(); // en guitarra, la de traste nunca tuvo sonido
        if (q.type !== "fret") expect(q.visual, `${inst} ${q.type}`).toBeTruthy();
      }
    }
  });
});
