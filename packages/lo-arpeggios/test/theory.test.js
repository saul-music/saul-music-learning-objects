import { describe, expect, it } from "vitest";
import { Note } from "tonal";
import {
  arpeggio, chordsUpTo, isStepTap, judgeTap, ladderPlaces, makeQuestion, NOT_IN_CHORD, parseChord, placesOf, ROUNDS, roomFrom,
  rootPlace, semitonesOf, STAGE_CHORDS, stageOf, STEP_CHOICES, stepQuestion, whichStepQuestion,
} from "../src/theory.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const repeat = (n, seed, fn) => { const rng = seeded(seed); for (let i = 0; i < n; i++) fn(rng); };
const semis = (a, b) => (Note.chroma(b) - Note.chroma(a) + 12) % 12;
const INSTRUMENTS = ["guitar", "bass", "keyboard"];
const ALL = chordsUpTo(3);

describe("Escalera del acorde: el arpegio", () => {
  it("C mayor es C E G C, A menor es A C E A y Bb mayor se escribe con bemoles", () => {
    expect(arpeggio("C", "major")).toEqual(["C", "E", "G", "C"]);
    expect(arpeggio("A", "minor")).toEqual(["A", "C", "E", "A"]);
    expect(arpeggio("D", "major")).toEqual(["D", "F#", "A", "D"]);
    expect(arpeggio("Bb", "major")).toEqual(["Bb", "D", "F", "Bb"]);
  });

  it("cada acorde de las etapas da 3ª de 4 (mayor) o 3 (menor) medios tonos y 5ª de 7, sin dobles alteraciones", () => {
    for (const name of ALL) {
      const { root, quality } = parseChord(name);
      const [a, t, f] = arpeggio(root, quality);
      expect([semis(a, t), semis(a, f)]).toEqual(quality === "major" ? [4, 7] : [3, 7]);
      expect(t + f).not.toMatch(/##|bb/);
    }
  });
});

describe("Escalera del acorde: etapas", () => {
  it("de 10 rondas: 4 en la etapa 1, 3 en la 2 y 3 en la 3", () => {
    const stages = Array.from({ length: ROUNDS }, (_, i) => stageOf(i + 1));
    expect(stages).toEqual([1, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  });

  it("los acordes son los más usados de la Biblioteca, y cada etapa suma los suyos", () => {
    expect(STAGE_CHORDS[1]).toEqual(["G", "A", "D", "C", "E", "Em", "Am"]);
    expect(chordsUpTo(2)).toHaveLength(11);
    expect(ALL).toHaveLength(15);
    expect(new Set(ALL).size).toBe(15);
  });

  it("ninguna ronda sale de su etapa, y las etapas 2 y 3 sí traen sus acordes nuevos", () => {
    for (const inst of INSTRUMENTS) {
      const seen = { 2: false, 3: false };
      repeat(600, 4, (rng) => {
        const round = 1 + Math.floor(rng() * ROUNDS);
        const stage = stageOf(round);
        const q = makeQuestion(rng, inst, { round, rounds: ROUNDS });
        expect(chordsUpTo(stage)).toContain(q.name);
        if (stage > 1 && STAGE_CHORDS[stage].includes(q.name)) seen[stage] = true;
      });
      expect(seen).toEqual({ 2: true, 3: true });
    }
  });
});

describe("Escalera del acorde: el instrumento", () => {
  it("en los tres instrumentos, cada acorde tiene una raíz desde la que la escalera entera cabe en el tramo", () => {
    for (const inst of INSTRUMENTS) {
      for (const name of ALL) {
        const { root, quality } = parseChord(name);
        const start = rootPlace(inst, root);
        expect(start, `${name} en ${inst}`).not.toBeNull();
        const places = ladderPlaces(inst, start, quality);
        expect(places.every(Boolean), `${name} en ${inst}`).toBe(true);
        expect(places.map((p) => p.midi)).toEqual(semitonesOf(quality).map((s) => start.midi + s));
      }
    }
  });

  it("la raíz marcada es la más grave que deja sitio (en la guitarra, D al aire en la 4ª cuerda; E en la 6ª)", () => {
    expect(rootPlace("guitar", "D")).toEqual({ string: 4, fret: 0, midi: 50 });
    expect(rootPlace("guitar", "E")).toEqual({ string: 6, fret: 0, midi: 40 });
    expect(rootPlace("bass", "D")).toEqual({ string: 2, fret: 0, midi: 38 });
    expect(rootPlace("keyboard", "C")).toEqual({ midi: 48 });
  });

  it("la escalera de D en la guitarra va en las cuerdas 4 a 2: trastes 0, 4, 2 y 3", () => {
    const p = ladderPlaces("guitar", rootPlace("guitar", "D"), "major");
    expect(p.map(({ string, fret }) => [string, fret])).toEqual([[4, 0], [4, 4], [3, 2], [2, 3]]);
  });

  it("una raíz es demasiado aguda si su 8ª se sale del tramo", () => {
    expect(roomFrom("guitar", 57)).toBe(true); // A3: su 8ª, A4, está en la 1ª cuerda, traste 5
    expect(roomFrom("guitar", 58)).toBe(false);
    expect(roomFrom("keyboard", 59)).toBe(true);
    expect(roomFrom("keyboard", 60)).toBe(false);
  });
});

describe("Escalera del acorde: «Arma el arpegio»", () => {
  const t = { instrument: "guitar", root: "D", quality: "major" };
  const place = (midi) => placesOf("guitar").find((p) => p.midi === midi);

  it("se arma en orden, cada paso doce, cuatro o siete medios tonos sobre la 1ª tocada", () => {
    const taps = [];
    for (const midi of [50, 54, 57, 62]) {
      expect(judgeTap(t, taps, place(midi))).toBe("right");
      taps.push(place(midi));
    }
  });

  it("otra nota es un error; la nota pedida en otra octava, una D muy aguda o repetir una nota no cuentan", () => {
    expect(judgeTap(t, [], place(52))).toBe("wrong"); // E no es la 1ª
    expect(judgeTap(t, [], place(62))).toBe("high"); // D4: su 8ª no está en la guitarra hasta el traste 5
    expect(judgeTap(t, [place(50)], place(66))).toBe("octave"); // F#4: la 3ª, pero una octava arriba
    expect(judgeTap(t, [place(50)], place(55))).toBe("wrong"); // G no es la 3ª de D mayor
    expect(judgeTap(t, [place(50)], place(53))).toBe("wrong"); // F es la 3ª de D menor
    expect(judgeTap(t, [place(50)], place(50))).toBe("again");
    expect(judgeTap(t, [place(50), place(54), place(57)], place(50))).toBe("again");
  });
});

describe("Escalera del acorde: «Toca la 3ª»", () => {
  it("vale la nota pedida más aguda que la raíz marcada, y las respuestas marcadas son todas así", () => {
    repeat(300, 5, (rng) => {
      for (const inst of INSTRUMENTS) {
        const q = stepQuestion(rng, inst, 3);
        expect(q.answer).toBe(arpeggio(q.root, q.quality)[[1, 3, 5, 8].indexOf(q.step)]);
        expect(q.answers.length).toBeGreaterThan(0);
        for (const p of q.answers) expect(isStepTap(q, p)).toBe(true);
        expect(isStepTap(q, q.start)).toBe(false);
      }
    });
  });

  it("la 8ª tiene el mismo nombre que la 1ª", () => {
    repeat(300, 3, (rng) => {
      const q = stepQuestion(rng, "guitar", 1);
      if (q.step === 8) expect(q.answer).toBe(q.root);
    });
  });
});

describe("Escalera del acorde: «¿Qué paso es?»", () => {
  it("cuatro alternativas fijas, una correcta, y la nota marcada está a la distancia que dice la respuesta", () => {
    const seen = new Set();
    repeat(600, 6, (rng) => {
      for (const inst of INSTRUMENTS) {
        const q = whichStepQuestion(rng, inst, 3);
        expect(q.choices).toEqual(STEP_CHOICES);
        expect(q.choices[q.correct]).toBe(q.answer);
        expect(q.target).not.toBeNull();
        const d = q.target.midi - q.start.midi;
        const want = { "3ª": semitonesOf(q.quality)[1], "5ª": 7, "8ª": 12 }[q.answer];
        if (q.answer === NOT_IN_CHORD) expect([2, 5, 9]).toContain(d);
        else expect(d).toBe(want);
        seen.add(q.answer);
      }
    });
    expect(seen).toEqual(new Set(STEP_CHOICES));
  });
});
