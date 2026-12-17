import { describe, expect, it } from "vitest";
import { chroma, isNote, positionsIn } from "@saul-music/instruments";
import {
  FRETS, fretsText, KEYS, landmark, makeQuestion, octaveOf, octaveRelation, OPEN_STRINGS, spell, stageOf, TUNINGS, twinOf, walk,
} from "../src/theory.js";

/** Generador con semilla, para repetir las partidas. */
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const BLACK = [1, 3, 6, 8, 10];
const INSTRUMENTS = ["guitar", "bass", "keyboard"];

/** Muchas preguntas de una ronda, para revisar sus reglas. */
function many(instrument, round, n = 300) {
  const rng = seeded(round * 101 + instrument.length);
  return Array.from({ length: n }, () => makeQuestion(rng, instrument, { round, rounds: 10 }));
}

describe("etapas de la partida", () => {
  it("las rondas 1 a 4 son la etapa 1, de 5 a 7 la 2 y de 8 a 10 la 3", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => stageOf(r, 10))).toEqual([1, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  });

  it("la etapa 1 son naturales hasta el traste 5 (en el teclado, una octava); la 2, naturales hasta el 12 (dos octavas)", () => {
    for (const inst of INSTRUMENTS) {
      for (const round of [1, 5]) {
        for (const q of many(inst, round)) {
          const places = [q.place, ...(q.answers ?? [])].filter(Boolean);
          for (const p of places) {
            expect(BLACK.includes(chroma(p.midi)), `${inst} ronda ${round}: ${q.name}`).toBe(false);
            if (inst === "keyboard") expect(p.midi >= KEYS[q.stage][0] && p.midi <= KEYS[q.stage][1]).toBe(true);
            else expect(p.fret >= 0 && p.fret <= FRETS[q.stage][1]).toBe(true);
          }
        }
      }
    }
  });

  it("la etapa 3 trae sostenidos y bemoles, escritos de las dos formas", () => {
    for (const inst of INSTRUMENTS) {
      const names = many(inst, 9).map((q) => q.name);
      expect(names.some((n) => n.endsWith("#")), inst).toBe(true);
      expect(names.some((n) => n.endsWith("b")), inst).toBe(true);
      expect(names.some((n) => n.length === 1), inst).toBe(true);
    }
  });

  it("mezcla los tres tipos; el teclado de una octava no tiene eco", () => {
    for (const inst of ["guitar", "bass"]) {
      const types = new Set(many(inst, 2).map((q) => q.type));
      expect([...types].sort(), inst).toEqual(["echo", "name", "tap"]);
    }
    expect([...new Set(many("keyboard", 2).map((q) => q.type))].sort()).toEqual(["name", "tap"]);
    expect([...new Set(many("keyboard", 6).map((q) => q.type))].sort()).toEqual(["echo", "name", "tap"]);
  });
});

describe("las preguntas", () => {
  it("«toca G en la 4ª cuerda»: las respuestas son esa nota y en esa cuerda (o en la octava pedida)", () => {
    for (const inst of INSTRUMENTS) {
      for (const round of [1, 5, 9]) {
        for (const q of many(inst, round).filter((x) => x.type === "tap")) {
          expect(q.answers.length, `${inst} ${q.name}`).toBeGreaterThan(0);
          for (const p of q.answers) {
            expect(isNote(q.name, p.midi)).toBe(true);
            if (inst !== "keyboard") expect(p.string).toBe(q.string);
            else if (q.octave) expect(octaveOf(p.midi, q.keys)).toBe(q.octave);
          }
          // En el mástil están todos los lugares de la nota en esa cuerda (el 0 y el 12, por ejemplo).
          if (inst !== "keyboard") {
            const all = positionsIn(TUNINGS[inst], q.frets).filter((p) => p.string === q.string && isNote(q.name, p.midi));
            expect(q.answers.map((p) => p.fret)).toEqual(all.map((p) => p.fret));
          }
        }
      }
    }
  });

  it("«¿qué nota es?»: cuatro nombres distintos, la respuesta entre ellos y nunca su otro nombre", () => {
    for (const inst of INSTRUMENTS) {
      for (const round of [1, 5, 9]) {
        for (const q of many(inst, round).filter((x) => x.type === "name")) {
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.choices[q.correct]).toBe(q.name);
          expect(isNote(q.name, q.place.midi)).toBe(true);
          if (twinOf(q.name)) expect(q.choices).not.toContain(twinOf(q.name));
          if (q.stage < 3) for (const c of q.choices) expect(c, `${inst} ${q.name}: ${c}`).toMatch(/^[A-G]$/);
        }
      }
    }
  });

  it("el eco: la misma nota en otra cuerda (u otra octava), dentro del tramo", () => {
    for (const inst of INSTRUMENTS) {
      for (const round of [1, 5, 9]) {
        for (const q of many(inst, round).filter((x) => x.type === "echo")) {
          expect(q.answers.length).toBeGreaterThan(0);
          for (const p of q.answers) {
            expect(isNote(q.name, p.midi)).toBe(true);
            if (inst === "keyboard") {
              expect(Math.abs(p.midi - q.place.midi)).toBe(12);
              expect(octaveOf(p.midi, q.keys)).toBe(q.octave);
            } else {
              expect(q.string).not.toBe(q.place.string);
              expect(p.string).toBe(q.string);
              expect(p.fret <= q.frets[1]).toBe(true);
            }
          }
        }
      }
    }
  });

  it("cada pregunta explica dónde está, sin otro nombre que el pedido", () => {
    for (const inst of INSTRUMENTS) {
      for (const q of many(inst, 9, 100)) {
        expect(q.explain.length, `${inst} ${q.type}`).toBeGreaterThan(10);
        if (twinOf(q.name)) expect(q.explain).not.toContain(twinOf(q.name));
      }
    }
  });
});

describe("textos", () => {
  it("el camino por la cuerda, de natural en natural", () => {
    expect(walk(OPEN_STRINGS, 4, 5, "G")).toBe("En la 4ª cuerda, desde D al aire: E en el 2, F en el 3 y G en el 5");
    expect(walk(OPEN_STRINGS, 6, 0, "E")).toBe("E es la 6ª cuerda al aire");
    expect(walk(OPEN_STRINGS, 5, 1, "Bb")).toBe("En la 5ª cuerda, desde A al aire: Bb en el 1, un traste después de A");
    expect(walk(OPEN_STRINGS, 2, 9, "Ab")).toMatch(/G en el 8 y Ab en el 9, un traste después de G$/);
  });

  it("los nombres de las teclas negras, sus dos formas y dónde están en el teclado", () => {
    expect(spell(61)).toBe("C#");
    expect(spell(61, true)).toBe("Db");
    expect(spell(60, true)).toBe("C");
    expect(twinOf("Gb")).toBe("F#");
    expect(twinOf("G")).toBeNull();
    expect(landmark(60)).toBe("está justo a la izquierda del grupo de dos negras");
    expect(landmark(66)).toBe("es la 1ª negra del grupo de tres");
  });

  it("los trastes y la octava, en palabras", () => {
    expect(fretsText([0, 12])).toBe("al aire y en el traste 12");
    expect(fretsText([5])).toBe("en el traste 5");
    expect(fretsText([3, 15])).toBe("en los trastes 3 y 15");
    expect(octaveRelation(45, 45)).toBe("el mismo sonido exacto (unísono)");
    expect(octaveRelation(45, 57)).toBe("la misma nota, una octava más aguda");
    expect(octaveRelation(57, 33)).toBe("la misma nota, 2 octavas más grave");
  });
});
