import { describe, expect, it } from "vitest";
import {
  barreShape, bassPlaces, bassVoicing, chordFor, chordsOf, firstShape, isThirdTap, keyVoicing, LATER_CHORDS, makeQuestion,
  OPEN_CHORDS, parseChord, progressionIn, progressionQuestion, progressionsFor, rootPlaceFor, ROUNDS, stageOf, triad, voicing, windowOf, shapePlaces,
} from "../src/theory.js";

const INSTRUMENTS = ["guitar", "keyboard", "bass"];
const pc = (m) => ((m % 12) + 12) % 12;
const PC = { C: 0, "C#": 1, Db: 1, D: 2, Eb: 3, "D#": 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/** Las clases de altura de un acorde: { 1ª, 3ª, 5ª }. */
const triadPcs = (name) => {
  const { root, quality } = parseChord(name);
  return triad(root, quality).map((n) => PC[n]);
};

describe("las notas", () => {
  it("escribe bien la 3ª y la 5ª", () => {
    expect(triad("Bb", "major")).toEqual(["Bb", "D", "F"]);
    expect(triad("C#", "minor")).toEqual(["C#", "E", "G#"]);
    expect(triad("F#", "minor")).toEqual(["F#", "A", "C#"]);
  });
});

describe("las etapas", () => {
  it("reparte 4, 3 y 3 rondas", () => {
    const stages = Array.from({ length: ROUNDS }, (_, i) => stageOf(i + 1, ROUNDS));
    expect(stages).toEqual([1, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  });
  it("en las etapas 1 y 2 solo suenan los abiertos; en la 2, en otra posición", () => {
    const rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      const a = chordFor(rng, 1);
      expect(OPEN_CHORDS).toContain(a.name);
      expect(a.alt).toBe(false);
      const b = chordFor(rng, 2);
      expect(OPEN_CHORDS).toContain(b.name);
      expect(b.alt).toBe(true);
    }
  });
  it("en la etapa 3 suenan también los nuevos, siempre en su forma de siempre", () => {
    const rng = seeded(11);
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const c = chordFor(rng, 3);
      seen.add(c.name);
      if (LATER_CHORDS.includes(c.name)) expect(c.alt).toBe(false);
    }
    for (const n of [...OPEN_CHORDS, ...LATER_CHORDS]) expect(seen).toContain(n);
  });
});

describe("las formas de guitarra", () => {
  it("con cejilla: la forma de E o de A de traste más bajo", () => {
    expect(barreShape("G", "major")).toEqual([3, 5, 5, 4, 3, 3]);
    expect(barreShape("G", "minor")).toEqual([3, 5, 5, 3, 3, 3]);
    expect(barreShape("D", "major")).toEqual([-1, 5, 7, 7, 7, 5]);
    expect(barreShape("C", "major")).toEqual([-1, 3, 5, 5, 5, 3]);
    expect(barreShape("E", "minor")).toEqual([-1, 7, 9, 9, 8, 7]);
    expect(barreShape("A", "minor")).toEqual([5, 7, 7, 5, 5, 5]);
  });
  it("cada forma suena con su 1ª, su 3ª y su 5ª, y nada más", () => {
    for (const name of [...OPEN_CHORDS, ...LATER_CHORDS]) {
      const { root, quality } = parseChord(name);
      const want = new Set(triadPcs(name));
      for (const f of [firstShape(root, quality), barreShape(root, quality)]) {
        const got = new Set(shapePlaces(f).map((p) => pc(p.midi)));
        expect(got).toEqual(want);
      }
    }
  });
  it("la otra posición no es la de siempre", () => {
    for (const name of OPEN_CHORDS) {
      const { root, quality } = parseChord(name);
      expect(barreShape(root, quality)).not.toEqual(firstShape(root, quality));
    }
  });
  it("el tramo dibujado contiene la forma y tiene al menos 4 trastes", () => {
    for (const name of [...OPEN_CHORDS, ...LATER_CHORDS]) {
      const { root, quality } = parseChord(name);
      for (const f of [firstShape(root, quality), barreShape(root, quality)]) {
        const places = shapePlaces(f);
        const [lo, hi] = windowOf(places);
        expect(hi - lo).toBeGreaterThanOrEqual(4);
        expect(hi).toBeLessThanOrEqual(12);
        for (const p of places) expect(p.fret === 0 || (p.fret >= lo && p.fret <= hi)).toBe(true);
        if (places.some((p) => p.fret === 0)) expect(lo).toBe(0);
      }
    }
  });
});

describe("el teclado", () => {
  it("posición fundamental e inversiones, dentro del tramo", () => {
    expect(keyVoicing("C", "major")).toEqual([48, 52, 55]);
    expect(keyVoicing("C", "minor", 1)).toEqual([51, 55, 60]);
    expect(keyVoicing("C", "major", 2)).toEqual([55, 60, 64]);
    for (const name of [...OPEN_CHORDS, ...LATER_CHORDS]) {
      const { root, quality } = parseChord(name);
      for (const inv of [0, 1, 2]) {
        const v = keyVoicing(root, quality, inv);
        expect(Math.min(...v)).toBeGreaterThanOrEqual(48);
        expect(Math.max(...v)).toBeLessThanOrEqual(71);
        expect(new Set(v.map(pc))).toEqual(new Set(triadPcs(name)));
      }
    }
  });
  it("la 1ª inversión deja la 3ª abajo y la 2ª, la raíz arriba", () => {
    const [low] = keyVoicing("D", "minor", 1);
    expect(pc(low)).toBe(PC.F);
    const v = keyVoicing("D", "minor", 2);
    expect(pc(v[1])).toBe(PC.D);
  });
});

describe("el bajo", () => {
  it("el arpegio desde la raíz más grave y, en la etapa 2, con la 3ª arriba", () => {
    expect(bassVoicing("E", "major")).toEqual([28, 32, 35, 40]);
    expect(bassVoicing("D", "minor")).toEqual([38, 41, 45, 50]);
    expect(bassVoicing("D", "major", true)).toEqual([45, 50, 54]);
    for (const name of [...OPEN_CHORDS, ...LATER_CHORDS]) {
      const { root, quality } = parseChord(name);
      for (const high of [false, true]) {
        const notes = bassVoicing(root, quality, high);
        expect(Math.max(...notes)).toBeLessThanOrEqual(55); // lo más agudo que pide un juego en el bajo
        const places = bassPlaces(notes);
        expect(places.map((p) => p.midi)).toEqual(notes);
      }
    }
  });
  it("cada nota en la misma cuerda más arriba o en una más aguda, y compacto", () => {
    expect(bassPlaces([45, 50, 54]).map((p) => [p.string, p.fret])).toEqual([[3, 12], [2, 12], [1, 11]]);
    const e = bassPlaces([28, 32, 35, 40]);
    expect(e.map((p) => [p.string, p.fret])).toEqual([[4, 0], [4, 4], [3, 2], [2, 2]]);
  });
});

describe("cómo suena en cada instrumento", () => {
  it("cada nota mostrada es del acorde y la 3ª está", () => {
    for (const inst of INSTRUMENTS) {
      for (const name of [...OPEN_CHORDS, ...LATER_CHORDS]) {
        const { root, quality } = parseChord(name);
        for (const alt of OPEN_CHORDS.includes(name) ? [false, true] : [false]) {
          const v = voicing(inst, root, quality, { alt, inversion: 2 });
          expect(v.places.every((p) => p.degree >= 0)).toBe(true);
          expect(v.places.some((p) => p.degree === 1)).toBe(true);
          expect(new Set(v.chord.map(pc))).toEqual(new Set(triadPcs(name)));
          const [r, t, f] = triadPcs(name);
          let arp = [r, t, f]; // guitarra y teclado: 1ª – 3ª – 5ª
          if (inst === "bass") arp = alt ? [f, r, t] : [r, t, f, r]; // bajo: 1-3-5-8, o 5-8 y la 3ª arriba
          expect(v.arp.map(pc)).toEqual(arp);
        }
      }
    }
  });
});

describe("las progresiones", () => {
  it("escribe los grados en el tono", () => {
    expect(progressionIn("G", ["I", "V", "vi", "IV"])).toEqual(["G", "D", "Em", "C"]);
    expect(progressionIn("A", ["I", "iii", "IV", "V"])).toEqual(["A", "C#m", "D", "E"]);
    expect(progressionIn("F", ["I", "IV", "V", "I"])).toEqual(["F", "Bb", "C", "F"]);
  });
  it("solo usa acordes de la etapa, y hay varias para elegir", () => {
    for (const stage of [1, 2, 3]) {
      const all = progressionsFor(stage);
      expect(all.length).toBeGreaterThanOrEqual(stage === 3 ? 20 : 8);
      for (const p of all) for (const c of p.chords) expect(chordsOf(stage)).toContain(c);
    }
  });
});

describe("las preguntas", () => {
  it("salen los tres tipos y cada uno con lo suyo", () => {
    const rng = seeded(3);
    const count = { ear: 0, progression: 0, third: 0 };
    for (const inst of INSTRUMENTS) {
      for (let i = 0; i < 300; i++) {
        const t = makeQuestion(rng, inst, { round: (i % 10) + 1, rounds: 10 });
        count[t.type] += 1;
        expect(chordsOf(t.stage)).toContain(t.name);
        if (t.type === "ear") {
          expect(t.choices[t.correct]).toBe(t.quality === "major" ? "Mayor" : "Menor");
          expect(new Set(t.contrast.chord.map(pc))).not.toEqual(new Set(t.chord.map(pc)));
        }
        if (t.type === "progression") {
          expect(t.chords).toHaveLength(4);
          expect(t.sounds).toHaveLength(4);
          expect(t.chords[t.at]).toBe(t.name);
          // la casilla marcada no se repite: ninguna otra dice la respuesta
          expect(t.chords.filter((c) => parseChord(c).root === t.root)).toHaveLength(1);
        }
        if (t.type === "third") {
          expect(t.answers.length).toBeGreaterThan(0);
          for (const p of t.answers) expect(isThirdTap(t, p)).toBe(true);
          expect(t.answer).not.toBe(t.otherThird);
        }
      }
    }
    for (const k of Object.keys(count)) expect(count[k]).toBeGreaterThan(150);
  });
  it("en una progresión se pregunta por mayores y por menores", () => {
    const rng = seeded(5);
    const q = { major: 0, minor: 0 };
    for (let i = 0; i < 200; i++) q[progressionQuestion(rng, "guitar", (i % 3) + 1).quality] += 1;
    expect(q.major).toBeGreaterThan(50);
    expect(q.minor).toBeGreaterThan(50);
  });
  it("la raíz para tocar la 3ª: la más grave en las etapas 1 y 3, otra en la 2", () => {
    expect(rootPlaceFor("guitar", "D", 1)).toEqual({ string: 4, fret: 0, midi: 50 });
    expect(rootPlaceFor("bass", "D", 1)).toEqual({ string: 2, fret: 0, midi: 38 });
    expect(rootPlaceFor("keyboard", "D", 1)).toEqual({ midi: 50 });
    const other = rootPlaceFor("guitar", "D", 2, () => 0);
    expect(other).not.toEqual({ string: 4, fret: 0, midi: 50 });
    expect(pc(other.midi)).toBe(PC.D);
  });
  it("tocar la 3ª: vale solo la que sonó y más aguda que la raíz", () => {
    const t = { answer: "F#", start: { midi: 50 } };
    expect(isThirdTap(t, { midi: 54 })).toBe(true);
    expect(isThirdTap(t, { midi: 66 })).toBe(true);
    expect(isThirdTap(t, { midi: 42 })).toBe(false);
    expect(isThirdTap(t, { midi: 53 })).toBe(false);
  });
});

