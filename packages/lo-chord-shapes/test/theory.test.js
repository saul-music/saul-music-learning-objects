import { describe, expect, it } from "vitest";
import { Note } from "tonal";
import {
  barreOf, bassArp, buildQuestion, chordFigure, chordNotes, chordsOf, figureMidis, formOf, judgeBuild, makeQuestion, missingOf,
  nameQuestion, noteQuestion, QUALITIES, ROOTS, shapeMidis, shapeOf, shapesOf, stageOf, STAGE_CHORDS, TUNING,
} from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };
const pcs = (midis) => [...new Set(midis.map((m) => m % 12))].sort((a, b) => a - b);
const chordPcs = (name) => {
  const q = name.endsWith("m") ? "minor" : "major";
  return [...new Set(chordNotes(name.replace(/m$/, ""), q).map((n) => Note.chroma(n)))].sort((a, b) => a - b);
};
const INSTRUMENTS = ["guitar", "keyboard", "bass"];
const ALL = chordsOf(3);

describe("Manos de acorde: las formas", () => {
  it("cada forma de chords-db suena solo con notas de su acorde", () => {
    for (const r of ROOTS) for (const q of QUALITIES) for (const shape of shapesOf(r, q)) {
      const chromas = new Set(chordNotes(r, q).map((n) => Note.chroma(n)));
      for (const m of shapeMidis(shape)) expect(chromas.has(m % 12)).toBe(true);
    }
  });

  it("las formas de guitarra son las del sitio y caben en los trastes 0 a 4", () => {
    expect(shapeOf("G").f).toEqual([3, 2, 0, 0, 0, 3]);
    expect(shapeOf("C").f).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(shapeOf("Dm").f).toEqual([-1, -1, 0, 2, 3, 1]);
    expect(shapeOf("F").f).toEqual([1, 3, 3, 2, 1, 1]);
    expect(shapeOf("Bm").f).toEqual([2, 2, 4, 4, 3, 2]);
    for (const name of ALL) expect(Math.max(...shapeOf(name).f)).toBeLessThanOrEqual(4);
  });

  it("solo F y Bm llevan cejilla, de la 6ª a la 1ª", () => {
    expect(barreOf(shapeOf("F"))).toEqual({ fret: 1, from: 6, to: 1 });
    expect(barreOf(shapeOf("Bm"))).toEqual({ fret: 2, from: 6, to: 1 });
    for (const name of ALL.filter((n) => n !== "F" && n !== "Bm")) expect(barreOf(shapeOf(name))).toBeNull();
  });

  it("en los tres instrumentos, la forma suena exactamente las notas del acorde", () => {
    for (const inst of INSTRUMENTS) for (const name of ALL) {
      expect(pcs(formOf(inst, name).midis), `${inst} ${name}`).toEqual(chordPcs(name));
    }
  });

  it("guitarra: las cuerdas que no se tocan son la × del diagrama", () => {
    expect(formOf("guitar", "C").muted).toEqual([6]);
    expect(formOf("guitar", "D").muted).toEqual([6, 5]);
    expect(formOf("guitar", "G").muted).toEqual([]);
  });

  it("teclado: tres teclas con la raíz abajo, entre C3 y B3", () => {
    for (const name of ALL) {
      const { keys } = formOf("keyboard", name);
      expect(keys).toHaveLength(3);
      expect(keys[0]).toBeGreaterThanOrEqual(48);
      expect(keys[0]).toBeLessThanOrEqual(59);
    }
  });

  it("bajo: el arpegio 1ª – 3ª – 5ª – 8ª sube y cabe en los trastes 0 a 7", () => {
    for (const name of ALL) {
      const arp = bassArp(name.replace(/m$/, ""), name.endsWith("m") ? "minor" : "major");
      const steps = arp.map((p) => p.midi - arp[0].midi);
      expect(steps).toEqual([0, name.endsWith("m") ? 3 : 4, 7, 12]);
      for (const p of arp) expect(p.fret).toBeLessThanOrEqual(7);
      for (let i = 1; i < arp.length; i++) expect(arp[i].string).toBeLessThanOrEqual(arp[i - 1].string);
    }
    expect(bassArp("E", "major").map((p) => [p.string, p.fret])).toEqual([[4, 0], [4, 4], [3, 2], [2, 2]]);
  });

  it("la figura que usa el sitio sigue igual", () => {
    expect(chordFigure("C", "major", "guitar").shape.f).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(chordFigure("C", "major", "keyboard").keys).toEqual([48, 52, 55]);
    expect(pcs(figureMidis(chordFigure("G", "minor", "bass")))).toEqual([2, 7, 10]);
  });
});

describe("Manos de acorde: las etapas", () => {
  it("cuatro rondas de la etapa 1, tres de la 2 y tres de la 3", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => stageOf(r))).toEqual([1, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  });

  it("primero cinco abiertos, después tres más y al final F y Bm", () => {
    expect(chordsOf(1)).toEqual(["G", "C", "D", "Em", "Am"]);
    expect(chordsOf(2)).toEqual([...STAGE_CHORDS[1], "A", "E", "Dm"]);
    expect(chordsOf(3)).toHaveLength(10);
  });

  it("cada pregunta usa solo acordes de su etapa, y en la 3 salen F y Bm", () => {
    for (const inst of INSTRUMENTS) for (const stage of [1, 2, 3]) {
      const seen = new Set();
      repeat(300, stage * 7, (rng) => {
        const q = makeQuestion(rng, inst, { round: { 1: 2, 2: 6, 3: 9 }[stage], rounds: 10 });
        expect(chordsOf(stage)).toContain(q.name);
        seen.add(q.name);
      });
      if (stage === 3) { expect(seen.has("F")).toBe(true); expect(seen.has("Bm")).toBe(true); }
      if (stage === 1) expect([...seen].sort()).toEqual([...chordsOf(1)].sort());
    }
  });

  it("los tres tipos de pregunta salen", () => {
    const types = new Set();
    repeat(200, 3, (rng) => types.add(makeQuestion(rng, "guitar", { round: 1, rounds: 10 }).type));
    expect([...types].sort()).toEqual(["build", "name", "note"]);
  });
});

describe("Manos de acorde: armar", () => {
  const rng = seeded(11);
  const build = (inst, name) => {
    for (let i = 0; i < 2000; i++) {
      const q = buildQuestion(rng, inst, 3);
      if (q.name === name) return q;
    }
    throw new Error(name);
  };

  it("guitarra: la forma de ejemplo se arma en cualquier orden; repetir un lugar solo suena", () => {
    const t = build("guitar", "C");
    expect(t.hint).toBeUndefined(); // la ayuda ya no viene sola: se pide con «Pista»
    const done = [];
    for (const p of [...t.targets].reverse()) {
      expect(judgeBuild(t, done, p)).toBe("right");
      done.push(p);
      expect(judgeBuild(t, done, p)).toBe("again");
    }
    expect(missingOf(t, done)).toEqual([]);
  });

  it("guitarra: vale cualquier forma con las notas del acorde, no solo la de ejemplo (O60)", () => {
    const t = build("guitar", "G");
    // G con la 2ª cuerda en el traste 3 (3 2 0 0 3 3) o al aire (3 2 0 0 0 3): las dos arman G, B y D
    const voicings = [
      [[6, 3], [5, 2], [4, 0], [3, 0], [2, 0], [1, 3]],
      [[6, 3], [5, 2], [4, 0], [3, 0], [2, 3], [1, 3]],
      [[5, 2], [4, 0], [3, 0]], // solo cuatro notas del acorde, en el centro del mástil
    ];
    for (const voicing of voicings) {
      const done = [];
      for (const [string, fret] of voicing) {
        const place = { string, fret, midi: TUNING[6 - string] + fret };
        expect(judgeBuild(t, done, place)).toBe("right");
        done.push(place);
      }
      expect(missingOf(t, done)).toEqual([]);
    }
  });

  it("guitarra: se completa cuando suenan todas sus notas; falta una → el lugar de la forma de ejemplo", () => {
    const t = build("guitar", "G");
    const at = (string, fret) => ({ string, fret, midi: TUNING[6 - string] + fret });
    const done = [at(3, 0), at(4, 0)]; // G y D
    const left = missingOf(t, done);
    expect(left).toHaveLength(1); // falta la B
    expect(left[0].midi % 12).toBe(11);
  });

  it("guitarra: una nota que no es del acorde es error, en cualquier lugar; cuerdas al aire o sin tocar ya no lo son", () => {
    const t = build("guitar", "C");
    expect(judgeBuild(t, [], { string: 6, fret: 3, midi: 43 })).toBe("right"); // G en la 6ª: es del acorde
    expect(judgeBuild(t, [], { string: 6, fret: 0, midi: 40 })).toBe("right"); // E al aire
    expect(judgeBuild(t, [], { string: 5, fret: 1, midi: 46 })).toBe("wrong"); // A♯
    expect(judgeBuild(t, [], { string: 2, fret: 3, midi: 62 })).toBe("wrong"); // D
  });

  it("guitarra: otro traste en una cuerda ya tocada vale si es del acorde (reemplaza al anterior)", () => {
    const t = build("guitar", "C");
    const done = [{ string: 5, fret: 3, midi: 48 }];
    expect(judgeBuild(t, done, { string: 5, fret: 7, midi: 52 })).toBe("right"); // E en la 5ª
    expect(judgeBuild(t, done, { string: 5, fret: 1, midi: 46 })).toBe("wrong");
    expect(judgeBuild(t, done, { string: 5, fret: 3, midi: 48 })).toBe("again");
  });

  it("guitarra: F se arma con sus seis cuerdas, con la cejilla en el traste 1", () => {
    const t = build("guitar", "F");
    expect(t.targets).toHaveLength(6);
    expect(t.barre).toEqual({ fret: 1, from: 6, to: 1 });
  });

  it("teclado: las tres notas en cualquier octava; otra nota es error", () => {
    const t = build("keyboard", "Am");
    expect(judgeBuild(t, [], { midi: 64 })).toBe("right"); // E4
    expect(judgeBuild(t, [{ midi: 64 }], { midi: 52 })).toBe("again"); // E3, ya está
    expect(judgeBuild(t, [], { midi: 50 })).toBe("wrong"); // D3
    expect(missingOf(t, [{ midi: 64 }, { midi: 57 }, { midi: 60 }])).toEqual([]);
  });

  it("bajo: la 1ª viene dada; la 3ª, la 5ª y la 8ª en cualquier lugar; otra octava no es error", () => {
    const t = build("bass", "G");
    expect(t.start.midi).toBe(31);
    expect(t.targets.map((p) => p.midi)).toEqual([35, 38, 43]);
    expect(judgeBuild(t, [], { string: 2, fret: 0, midi: 38 })).toBe("right"); // D al aire, la misma nota
    expect(judgeBuild(t, [], { string: 1, fret: 4, midi: 47 })).toBe("octave"); // B, una octava arriba
    expect(judgeBuild(t, [], { string: 3, fret: 1, midi: 34 })).toBe("wrong");
    expect(judgeBuild(t, [], t.start)).toBe("again");
    expect(missingOf(t, [{ string: 2, fret: 0, midi: 38 }]).map((p) => p.midi)).toEqual([35, 43]);
  });

  it("ninguna etapa trae la ayuda de entrada: la pregunta no lleva forma ni notas a la vista", () => {
    for (const stage of [1, 2, 3]) expect(buildQuestion(seeded(1), "guitar", stage).hint).toBeUndefined();
  });
});

describe("Manos de acorde: nombrar y la nota marcada", () => {
  it("las alternativas tienen la respuesta, sin repetir, y la trampa de la otra calidad cuando existe", () => {
    for (const inst of INSTRUMENTS) {
      repeat(400, 5, (rng) => {
        const stage = 1 + Math.floor(rng() * 3);
        const q = nameQuestion(rng, inst, stage);
        expect(new Set(q.choices).size).toBe(q.choices.length);
        expect(q.choices[q.correct]).toBe(q.name);
        const twin = q.name.endsWith("m") ? q.name.slice(0, -1) : `${q.name}m`;
        if (ALL.includes(twin)) expect(q.choices).toContain(twin);
        for (const c of q.choices) expect(ALL).toContain(c);
      });
    }
  });

  it("la nota marcada es del acorde, con su grado, y ninguna alternativa suena igual", () => {
    for (const inst of INSTRUMENTS) {
      repeat(400, 9, (rng) => {
        const q = noteQuestion(rng, inst, 3);
        expect(chordPcs(q.name)).toContain(q.mark.midi % 12);
        expect(Note.chroma(q.answer)).toBe(q.mark.midi % 12);
        expect(["1ª", "3ª", "5ª"]).toContain(q.degree);
        expect(q.choices[q.correct]).toBe(q.answer);
        expect(new Set(q.choices.map((c) => Note.chroma(c))).size).toBe(q.choices.length);
      });
    }
  });
});
