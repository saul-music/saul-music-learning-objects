import { describe, expect, it } from "vitest";
import { FIGURE_TYPES, figureProblems, flatFigures } from "../src/index.js";

const shape = { f: [0, 2, 2, 1, 0, 0], d: [0, 2, 3, 1, 0, 0], b: [] };

describe("figureProblems", () => {
  it("acepta figuras bien formadas, también dentro de un stack", () => {
    const ok = { type: "stack", items: [
      { type: "keyboard", from: 60, to: 67, marks: [{ midi: 64, kind: "source", label: "E" }] },
      { type: "table", head: ["A", "B"], rows: [["1", "2"]] },
      { type: "chords", items: [{ name: "E", shape }] },
      { type: "names", items: [{ name: "Em", note: "menor" }] },
      { type: "bars", name: "x", bars: ["C", ["C", "G"], "%"], captions: ["a", "b", "c"], play: true },
    ] };
    expect(figureProblems(ok)).toEqual([]);
    expect(flatFigures(ok)).toHaveLength(5);
  });

  it("avisa de lo que no sabe dibujar", () => {
    expect(figureProblems({ type: "foto" })).toEqual(["tipo desconocido: foto"]);
    expect(figureProblems({ type: "keyboard", from: 60, to: 64, marks: [{ midi: 70 }] })).toHaveLength(1);
    expect(figureProblems({ type: "table", head: ["A"], rows: [["1", "2"]] })).toHaveLength(1);
    expect(figureProblems({ type: "chords", items: [{ name: "X", shape: { f: [0], d: [0] } }] })).toHaveLength(1);
    expect(figureProblems({ type: "bars", bars: ["C", "G"], captions: ["solo una"] })).toHaveLength(1);
    expect(figureProblems({ type: "bars", bars: ["Dmaj7"], play: true })[0]).toMatch(/no se puede tocar/);
    expect(figureProblems({ type: "bars", bars: [[["C", 1], ["G", 2]]] })[0]).toMatch(/suma/);
  });

  it("lista los tipos que dibuja", () => {
    expect(FIGURE_TYPES).toContain("bars");
    expect(FIGURE_TYPES).toContain("stack");
  });
});
