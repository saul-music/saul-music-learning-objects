import { describe, expect, it } from "vitest";
import { barSeconds, chordShape, expandBars, parseChord } from "../src/index.js";

describe("«En un tema» (C87)", () => {
  it("reconoce los acordes que sabe tocar: mayores, menores y de séptima", () => {
    expect(parseChord("D")).toEqual({ root: "D", quality: "major" });
    expect(parseChord("Em")).toEqual({ root: "E", quality: "minor" });
    expect(parseChord("A7")).toEqual({ root: "A", quality: "7" });
    expect(parseChord("Db")).toEqual({ root: "C#", quality: "major" }); // misma forma que C#
    for (const x of ["Dmaj7", "Em7", "G/B", "%", "", "H"]) expect(parseChord(x), x).toBeNull();
  });

  it("toma la forma abierta de guitarra de cada acorde", () => {
    expect(chordShape("D").f).toEqual([-1, -1, 0, 2, 3, 2]);
    expect(chordShape("Em").f).toEqual([0, 2, 2, 0, 0, 0]);
  });

  it("el % repite el compás anterior y no puede abrir la grilla", () => {
    expect(expandBars(["D", "%", "G", "%"])).toEqual([
      { chord: "D", repeat: false }, { chord: "D", repeat: true }, { chord: "G", repeat: false }, { chord: "G", repeat: true },
    ]);
    expect(() => expandBars(["%", "D"])).toThrow();
  });

  it("un compás de 4/4 a 100 bpm dura 2,4 s", () => {
    expect(barSeconds({ bpm: 100, meter: [4, 4] })).toBeCloseTo(2.4);
  });
});
