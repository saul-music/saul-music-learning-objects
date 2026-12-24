import { describe, expect, it } from "vitest";
import { Note } from "tonal";
import {
  buildQuestion, chordName, formOf, identifyQuestion, judgeBuild, makeQuestion, missingOf, notesOf, powerShape, ROOTS, thirdQuestion,
} from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };
const semis = (a, b) => (Note.chroma(b) - Note.chroma(a) + 12) % 12;
const INST = ["guitar", "keyboard", "bass"];

describe("Acordes de quinta: las notas", () => {
  it("X5 es raíz y 5ª (7 semitonos), sin dobles alteraciones", () => {
    expect(notesOf("E", "power")).toEqual(["E", "B"]);
    expect(notesOf("Bb", "power")).toEqual(["Bb", "F"]);
    for (const r of ROOTS) {
      const [a, b] = notesOf(r, "power");
      expect(semis(a, b)).toBe(7);
      expect(a + b).not.toMatch(/##|bb/);
    }
  });
});

describe("Acordes de quinta: las formas", () => {
  it("guitarra: raíz en la 6ª o la 5ª cuerda, la 5ª en la de al lado dos trastes arriba y todo cabe en los trastes 0 a 9", () => {
    for (const r of ROOTS) {
      for (const rng of [() => 0, () => 0.9]) {
        const s = powerShape(r, rng);
        expect([6, 5]).toContain(s.string);
        expect(s.fifth).toMatchObject({ string: s.string - 1, fret: s.fret + 2 });
        expect(s.octave).toMatchObject({ string: s.string - 2, fret: s.fret + 2 });
        expect(s.root.midi % 12).toBe(Note.chroma(r));
        expect(s.fifth.midi - s.root.midi).toBe(7);
        expect(s.octave.midi - s.root.midi).toBe(12);
        expect(s.octave.fret).toBeLessThanOrEqual(9);
      }
    }
    expect(powerShape("E", () => 0).string).toBe(6);
    expect(powerShape("C", () => 0.9)).toMatchObject({ string: 5, fret: 3 });
  });

  it("en los tres instrumentos, un X5 suena la raíz, la 5ª y la 8ª; mayor y menor, su 3ª", () => {
    for (const inst of INST) for (const r of ROOTS) {
      const p = formOf(inst, r, "power", () => 0).midis;
      // En el bajo la 8ª solo cabe si la raíz no es muy aguda (Eb).
      expect(p.map((m) => m - p[0])).toEqual(inst === "bass" && p.length === 2 ? [0, 7] : [0, 7, 12]);
      const maj = formOf(inst, r, "major", () => 0).midis;
      const min = formOf(inst, r, "minor", () => 0).midis;
      const pcs = (m) => new Set(m.map((x) => x % 12));
      expect(pcs(maj).has((Note.chroma(r) + 4) % 12)).toBe(true);
      expect(pcs(min).has((Note.chroma(r) + 3) % 12)).toBe(true);
      expect(pcs(p).has((Note.chroma(r) + 4) % 12)).toBe(false);
      expect(pcs(p).has((Note.chroma(r) + 3) % 12)).toBe(false);
    }
  });

  it("bajo: la raíz y su 5ª caben en los trastes 0 a 7", () => {
    for (const r of ROOTS) {
      const f = formOf("bass", r, "power");
      for (const p of f.places) expect(p.fret).toBeLessThanOrEqual(7);
      expect(f.places[1].midi - f.start.midi).toBe(7);
    }
  });
});

describe("Acordes de quinta: armar", () => {
  const build = (inst, root) => {
    const rng = seeded(3);
    for (let i = 0; i < 500; i++) { const q = buildQuestion(rng, inst); if (q.root === root) return q; }
    throw new Error(root);
  };

  it("guitarra: la raíz y la 5ª, en cualquier orden; una segunda raíz suena y no cuenta", () => {
    const t = build("guitar", "E");
    const [root, fifth] = t.targets;
    expect(judgeBuild(t, [], fifth)).toBe("right");
    expect(judgeBuild(t, [fifth], fifth)).toBe("again");
    expect(judgeBuild(t, [fifth], root)).toBe("right");
    expect(missingOf(t, [fifth, root])).toEqual([]);
    expect(judgeBuild(t, [root], t.shape.octave)).toBe("extra"); // la raíz de arriba, con la raíz ya tocada
    expect(judgeBuild(t, [], t.shape.octave)).toBe("right"); // sola, es la raíz en otro lugar (O60)
  });

  it("guitarra: la raíz y la 5ª valen en cualquier cuerda y traste; la 3ª es error (O60)", () => {
    const t = build("guitar", "E");
    expect(judgeBuild(t, [], { string: 4, fret: 2, midi: 52 })).toBe("right"); // E en la 4ª cuerda
    expect(missingOf(t, [{ string: 4, fret: 2, midi: 52 }]).map((p) => p.midi % 12)).toEqual([11]); // falta la 5ª (B)
    expect(judgeBuild(t, [], { string: 3, fret: 1, midi: 56 })).toBe("wrong"); // G#, la 3ª de E
  });

  it("teclado: raíz y 5ª en cualquier octava; la 3ª es error", () => {
    const t = build("keyboard", "A");
    expect(judgeBuild(t, [], { midi: 69 })).toBe("right"); // A4
    expect(judgeBuild(t, [{ midi: 69 }], { midi: 57 })).toBe("again");
    expect(judgeBuild(t, [], { midi: 52 })).toBe("right"); // E3
    expect(judgeBuild(t, [], { midi: 61 })).toBe("wrong"); // C#
    expect(missingOf(t, [{ midi: 69 }])).toHaveLength(1);
  });

  it("bajo: la 5ª; la 8ª suena sin contar y otra octava de la 5ª no es error", () => {
    const t = build("bass", "G");
    expect(t.start.midi).toBe(31);
    expect(judgeBuild(t, [], { string: 3, fret: 2, midi: 35 })).toBe("wrong"); // B, la 3ª
    expect(judgeBuild(t, [], { string: 2, fret: 0, midi: 38 })).toBe("right");
    expect(judgeBuild(t, [], { string: 1, fret: 0, midi: 43 })).toBe("extra");
    expect(judgeBuild(t, [], { string: 1, fret: 7, midi: 50 })).toBe("elsewhere");
    expect(missingOf(t, [{ string: 3, fret: 0, midi: 38 }])).toEqual([]);
  });
});

describe("Acordes de quinta: nombrar y oír", () => {
  it("las alternativas son las tres calidades de la misma raíz, sin repetir", () => {
    for (const inst of INST) repeat(300, 4, (rng) => {
      const q = identifyQuestion(rng, inst);
      expect(q.choices.slice().sort()).toEqual([chordName(q.root, "major"), chordName(q.root, "minor"), chordName(q.root, "power")].sort());
      expect(q.choices[q.correct]).toBe(q.answer);
    });
  });

  it("«¿Tiene 3ª?» responde sí mayor, sí menor o no", () => {
    for (const inst of INST) repeat(300, 5, (rng) => {
      const q = thirdQuestion(rng, inst);
      expect(q.choices).toHaveLength(3);
      expect(q.choices[q.correct]).toBe({ power: "No, de quinta", major: "Sí, mayor", minor: "Sí, menor" }[q.kind]);
    });
  });

  it("salen los tres tipos y las 12 raíces", () => {
    const types = new Set(); const roots = new Set();
    repeat(400, 6, (rng) => { const q = makeQuestion(rng, "guitar"); types.add(q.type); roots.add(q.root); });
    expect([...types].sort()).toEqual(["build", "identify", "third"]);
    expect(roots.size).toBe(12);
  });
});
