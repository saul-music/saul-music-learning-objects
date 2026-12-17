import { describe, expect, it } from "vitest";
import { geometry, MAX_FRET } from "../src/fretboard.js";
import { BASS_TUNING, GUITAR_TUNING, isNote, keysIn, keysOf, noteName, pitchClass, positionsIn, positionsOf, reachable, spellingOf, stringsOf, validFrets, validKeys } from "../src/theory.js";

const NATURALS = ["C", "D", "E", "F", "G", "A", "B"];

describe("notas", () => {
  it("lee nombres en clave americana con alteraciones", () => {
    expect(["C", "C#", "Db", "E#", "Fb", "B#", "Bb", "G##"].map(pitchClass)).toEqual([0, 1, 1, 5, 4, 0, 10, 9]);
    expect(() => pitchClass("Do")).toThrow();
    expect(() => pitchClass("H")).toThrow();
  });

  it("nombra un MIDI con sostenidos y reconoce la nota en cualquier octava", () => {
    expect([60, 61, 69, 70, 40].map(noteName)).toEqual(["C", "C#", "A", "A#", "E"]);
    expect(isNote("C", 48) && isNote("C", 72) && isNote("Bb", 70)).toBe(true);
    expect(isNote("C", 61)).toBe(false);
  });
});

describe("escritura", () => {
  it("escribe cada sonido como lo pidió la lección y, si no, con sostenido", () => {
    const name = spellingOf(["C", "C#", "B", "Bb"]);
    expect([60, 61, 70, 71, 58, 63].map(name)).toEqual(["C", "C#", "Bb", "B", "Bb", "D#"]);
    expect(spellingOf()(70)).toBe("A#");
  });
});

describe("el mástil", () => {
  it("las cuerdas van de la 1ª (aguda) a la más grave", () => {
    expect(stringsOf(GUITAR_TUNING)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(stringsOf(BASS_TUNING)).toEqual([1, 2, 3, 4]);
  });

  it("en los trastes 0 a 3 están las siete notas naturales, en guitarra y en bajo", () => {
    for (const tuning of [GUITAR_TUNING, BASS_TUNING]) {
      for (const n of NATURALS) expect(positionsOf([n], tuning, [0, 3]).length, n).toBeGreaterThan(0);
    }
  });

  it("C en los primeros trastes de la guitarra: 5ª cuerda traste 3 y 2ª cuerda traste 1", () => {
    expect(positionsOf(["C"], GUITAR_TUNING, [0, 3]).map(({ string, fret }) => [string, fret])).toEqual([[2, 1], [5, 3]]);
    expect(positionsOf(["C"], BASS_TUNING, [0, 3]).map(({ string, fret }) => [string, fret])).toEqual([[3, 3]]);
  });

  it("un tramo tiene todos sus lugares y cada uno suena la nota de su cuerda más el traste", () => {
    const all = positionsIn(GUITAR_TUNING, [0, 3]);
    expect(all).toHaveLength(6 * 4);
    expect(all.find((p) => p.string === 6 && p.fret === 3).midi).toBe(43); // G2
    expect(positionsIn(BASS_TUNING, [5, 7])).toHaveLength(4 * 3);
  });
});

describe("el teclado", () => {
  it("una octava desde C4 y sus naturales", () => {
    expect(keysIn([60, 71])).toHaveLength(12);
    expect(keysOf(NATURALS, [60, 71])).toEqual([60, 62, 64, 65, 67, 69, 71]);
    expect(keysOf(["C"], [48, 72])).toEqual([48, 60, 72]);
  });
});

describe("tramos válidos y notas alcanzables (para validar lecciones)", () => {
  it("valida los tramos", () => {
    expect(validFrets([0, 3]) && validFrets([5, 9])).toBe(true);
    expect(validFrets([3, 3]) || validFrets([0, 13]) || validFrets([-1, 3]) || validFrets([0])).toBe(false);
    expect(validKeys([60, 71]) && validKeys([48, 72])).toBe(true);
    expect(validKeys([61, 71]) || validKeys([60, 70]) || validKeys([24, 36])).toBe(false);
  });

  it("dice si la nota se puede tocar en el tramo de cada instrumento", () => {
    expect(reachable("C", "guitar", { frets: [0, 3] })).toBe(true);
    expect(reachable("C", "bass", { frets: [0, 2] })).toBe(false); // en el bajo, C pide el traste 3
    expect(reachable("C#", "keyboard", { keys: [60, 71] })).toBe(true);
    expect(reachable("C", "keyboard", { keys: [62, 71] })).toBe(false);
  });
});

describe("geometría del mástil", () => {
  it("con el tramo completo mide lo mismo que el mástil de «Eco en el mástil»; el vertical de guitarra, con trastes cuadrados", () => {
    expect(geometry("horizontal", 6).size).toEqual({ width: 1000, height: 262 });
    // Trastes de 44 unidades, como la distancia entre cuerdas, para que quepa en el teléfono (C88).
    expect(geometry("vertical", 6).size).toEqual({ width: 330, height: 633 });
    expect(geometry("vertical", 6).fretW).toBe(geometry("vertical", 6).L.gap);
    expect(geometry("horizontal", 4).size).toEqual({ width: 1000, height: 206 });
    expect(geometry("vertical", 4, [0, MAX_FRET]).size).toEqual({ width: 300, height: 760 });
  });

  it("un tramo corto conserva el ancho de cada traste y se acorta", () => {
    const full = geometry("horizontal", 6);
    const short = geometry("horizontal", 6, [0, 3]);
    expect(short.fretW).toBe(full.fretW);
    expect(short.size.width).toBeCloseTo(90 + 3 * full.fretW + 20);
    expect(short.along(2)).toBe(full.along(2));
  });

  it("un tramo que no parte en 0 no tiene cejuela: su primer traste queda junto a la primera línea", () => {
    const g = geometry("horizontal", 6, [5, 8]);
    expect(g.base).toBe(4);
    expect(g.along(5)).toBeCloseTo(g.L.nut + 0.5 * g.fretW);
    expect(g.size.width).toBeCloseTo(90 + 4 * g.fretW + 20);
  });
});
