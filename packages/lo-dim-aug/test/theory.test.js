import { describe, expect, it } from "vitest";
import { Note } from "tonal";
import {
  BASE_OF, chordName, earQuestion, formOf, identifyQuestion, judgeMove, KINDS, makeQuestion, moveQuestion, notesOf, ROOTS, STAGE_KINDS, stageOf, voicing,
} from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };
const semis = (a, b) => (Note.chroma(b) - Note.chroma(a) + 12) % 12;
const INST = ["guitar", "keyboard", "bass"];
const pcs = (midis) => midis.map((m) => m % 12).sort((a, b) => a - b);
const chromas = (root, kind) => notesOf(root, kind).map((n) => Note.chroma(n)).sort((a, b) => a - b);

describe("Disminuidos y aumentados: las notas", () => {
  it("dim = 1 – 3m – 5dim (6 semitonos) y aug = 1 – 3M – 5aum (8), sin dobles alteraciones", () => {
    expect(notesOf("C", "dim")).toEqual(["C", "Eb", "Gb"]);
    expect(notesOf("C", "aug")).toEqual(["C", "E", "G#"]);
    expect(notesOf("E", "aug")).toEqual(["E", "G#", "B#"]);
    for (const r of ROOTS) {
      expect(semis(r, notesOf(r, "dim")[2])).toBe(6);
      expect(semis(r, notesOf(r, "aug")[2])).toBe(8);
      expect(notesOf(r, "dim").join("") + notesOf(r, "aug").join("")).not.toMatch(/##|bb/);
      expect(voicing(r, "dim")).toHaveLength(4);
    }
  });
});

describe("Disminuidos y aumentados: las formas", () => {
  it("en los tres instrumentos, las formas tienen exactamente las notas del acorde y la 5ª se mueve medio tono desde el acorde base", () => {
    for (const inst of INST) for (const r of ROOTS) for (const kind of KINDS) {
      const f = formOf(inst, r, kind);
      expect(pcs(f.midis), `${inst} ${chordName(r, kind)}`).toEqual(chromas(r, kind));
      expect(pcs(f.baseMidis), `${inst} ${chordName(r, BASE_OF[kind])}`).toEqual(chromas(r, BASE_OF[kind]));
      const shift = { major: 0, minor: 0, dim: -1, aug: 1 }[kind];
      expect(f.fifthTo.midi - f.fifthFrom.midi, `${inst} ${chordName(r, kind)}`).toBe(shift);
    }
  });

  it("guitarra: cada nota en un lugar real del tramo (trastes 0 a 9, la base hasta el 4), en cuerdas distintas y cercanas", () => {
    for (const r of ROOTS) for (const kind of KINDS) {
      const f = formOf("guitar", r, kind);
      expect(new Set(f.places.map((p) => p.string)).size, `${r}${kind}`).toBe(3);
      for (const p of [...f.places, ...f.base]) {
        expect(p.fret).toBeGreaterThanOrEqual(0);
        expect(p.fret).toBeLessThanOrEqual(9);
      }
      const frets = f.base.map((p) => p.fret);
      expect(Math.max(...frets) - Math.min(...frets), `${r}${kind}`).toBeLessThanOrEqual(4);
      expect(Math.max(...frets), `${r}${kind}`).toBeLessThanOrEqual(5);
    }
  });

  it("bajo: la raíz, la 3ª y la 5ª caben en los trastes 0 a 7", () => {
    for (const r of ROOTS) for (const kind of KINDS) {
      const f = formOf("bass", r, kind);
      for (const p of f.places) { expect(p.fret).toBeGreaterThanOrEqual(0); expect(p.fret).toBeLessThanOrEqual(7); }
    }
  });
});

describe("Disminuidos y aumentados: las etapas", () => {
  it("etapa 1: dim y menor; etapa 2: aug y mayor; etapa 3: los cuatro", () => {
    expect(STAGE_KINDS[1]).toEqual(["dim", "minor"]);
    expect(STAGE_KINDS[2]).toEqual(["aug", "major"]);
    expect(stageOf(1, 10)).toBe(1);
    expect(stageOf(4, 10)).toBe(1);
    expect(stageOf(5, 10)).toBe(2);
    expect(stageOf(7, 10)).toBe(2);
    expect(stageOf(8, 10)).toBe(3);
    for (const stage of [1, 2, 3]) repeat(200, 9 + stage, (rng) => {
      for (const q of [moveQuestion(rng, "guitar", stage), identifyQuestion(rng, "keyboard", stage), earQuestion(rng, "bass", stage)]) {
        expect(STAGE_KINDS[stage]).toContain(q.kind);
      }
    });
  });

  it("salen los tres tipos y las raíces", () => {
    const types = new Set(); const roots = new Set();
    repeat(500, 6, (rng) => { const q = makeQuestion(rng, "guitar", { round: 1 + Math.floor(rng() * 10), rounds: 10 }); types.add(q.type); roots.add(q.root); });
    expect([...types].sort()).toEqual(["ear", "identify", "move"]);
    expect(roots.size).toBe(ROOTS.length);
  });
});

describe("Disminuidos y aumentados: mover la 5ª", () => {
  const t = moveQuestion(() => 0, "keyboard", 1); // dim de la primera raíz
  it("la 5ª nueva en cualquier octava es correcta; la justa, la raíz y la 3ª no cierran; otra nota sí", () => {
    expect(t.kind).toBe("dim");
    const r = t.base[0].midi;
    expect(judgeMove(t, { midi: r + 6 + 12 })).toBe("right");
    expect(judgeMove(t, { midi: r + 6 })).toBe("right");
    expect(judgeMove(t, { midi: r + 7 })).toBe("same");
    expect(judgeMove(t, { midi: r })).toBe("chord");
    expect(judgeMove(t, { midi: r + 3 })).toBe("chord");
    expect(judgeMove(t, { midi: r + 8 })).toBe("wrong"); // la dirección contraria
    expect(judgeMove(t, { midi: r + 1 })).toBe("wrong");
  });

  it("el aumentado sube la 5ª", () => {
    const a = moveQuestion(() => 0, "keyboard", 2);
    expect(a.kind).toBe("aug");
    const r = a.base[0].midi;
    expect(judgeMove(a, { midi: r + 8 })).toBe("right");
    expect(judgeMove(a, { midi: r + 6 })).toBe("wrong");
  });
});

describe("Disminuidos y aumentados: nombrar y oír", () => {
  it("las alternativas son los cuatro tipos de la misma raíz, sin repetir, y la respuesta es una", () => {
    for (const inst of INST) repeat(300, 4, (rng) => {
      const q = identifyQuestion(rng, inst, 3);
      expect(q.choices.slice().sort()).toEqual(KINDS.map((k) => chordName(q.root, k)).sort());
      expect(q.choices[q.correct]).toBe(q.answer);
      const e = earQuestion(rng, inst, 3);
      expect(e.choices).toHaveLength(4);
      expect(new Set(e.choices).size).toBe(4);
      expect(e.choices[e.correct]).toBe(e.answer);
    });
  });
});

describe("Disminuidos y aumentados: cuerdas agudas", () => {
  it("la guitarra a veces usa las tres cuerdas más agudas, con las mismas notas", () => {
    let high = 0;
    for (const r of ROOTS) for (const kind of KINDS) {
      const f = formOf("guitar", r, kind, true);
      expect(pcs(f.midis), `${r}${kind}`).toEqual(chromas(r, kind));
      if (f.base.every((p) => p.string <= 3)) high++;
      for (const p of [...f.places, ...f.base]) { expect(p.fret).toBeGreaterThanOrEqual(0); expect(p.fret).toBeLessThanOrEqual(9); }
    }
    expect(high).toBeGreaterThan(20);
    const seen = new Set();
    repeat(200, 5, (rng) => { const q = moveQuestion(rng, "guitar", 3); seen.add(q.base.every((p) => p.string <= 3)); });
    expect(seen.size).toBe(2);
  });
});
