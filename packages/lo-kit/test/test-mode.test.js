import { describe, expect, it } from "vitest";
import { kindOf, passMark, pickTestQuestion, recipeTotal, signatureOf, slotsOf, TEST_PASS, TEST_ROUNDS } from "../src/test-mode.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);

describe("la prueba", () => {
  it("pide 10 preguntas y 7 aciertos", () => {
    expect(TEST_ROUNDS).toBe(10);
    expect(TEST_PASS).toBe(0.7);
    expect(passMark()).toBe(7);
    expect(passMark(10)).toBe(7);
  });

  it("el 70 % se redondea hacia arriba sin que el decimal flotante lo mueva", () => {
    expect(passMark(5)).toBe(4);
    expect(passMark(20)).toBe(14);
    expect(passMark(3)).toBe(3);
  });

  it("kindOf marca la pregunta con el tipo de su generador y la devuelve", () => {
    const q = { ask: "x" };
    expect(kindOf({ type: "find" }, q)).toBe(q);
    expect(q.kind).toBe("find");
  });
});

describe("slotsOf y recipeTotal", () => {
  it("cada clave de la receta es una casilla con su cantidad", () => {
    const slots = slotsOf({ recipe: { a: 3, b: 7 } });
    expect(slots.map((s) => [s.id, s.left])).toEqual([["a", 3], ["b", 7]]);
    expect(slots[0].kinds.has("a")).toBe(true);
  });

  it("un grupo reúne varios tipos", () => {
    const [read] = slotsOf({ recipe: { read: 3 }, groups: { read: ["split", "order"] } });
    expect([...read.kinds]).toEqual(["split", "order"]);
  });

  it("sin receta no hay casillas", () => {
    expect(slotsOf(undefined)).toEqual([]);
    expect(recipeTotal(undefined)).toBe(0);
    expect(recipeTotal({ recipe: { a: 4, b: 6 } })).toBe(10);
  });
});

describe("signatureOf", () => {
  it("distingue preguntas por su tarjeta y sus alternativas, no por el orden en que se sacaron", () => {
    const a = { kind: "k", eyebrow: "e", big: "C", ask: "¿?", choices: ["x", "y"] };
    expect(signatureOf(a)).toBe(signatureOf({ ...a }));
    expect(signatureOf(a)).not.toBe(signatureOf({ ...a, big: "D" }));
    expect(signatureOf(a)).not.toBe(signatureOf({ ...a, choices: ["x", "z"] }));
  });

  it("usa `type` si el generador no puso `kind`, y reconoce las que se responden tocando", () => {
    expect(signatureOf({ type: "t", ask: "a" })).toContain("t");
    expect(signatureOf({ kind: "k", ask: "a", answerOn: () => null })).not.toBe(signatureOf({ kind: "k", ask: "a" }));
  });
});

/** Un juego de juguete con tres tipos y 6 preguntas distintas por tipo. */
const toyGame = (rng) => {
  const kind = ["a", "b", "c"][Math.floor(rng() * 3)];
  const n = Math.floor(rng() * 6);
  return { kind, ask: `${kind}${n}`, choices: [`${n}`] };
};

function play(make, test, seed = 3, rounds = TEST_ROUNDS) {
  const rng = seeded(seed);
  const slots = slotsOf(test);
  const seen = new Set();
  const drawn = [];
  for (let round = 1; round <= rounds; round++) drawn.push(pickTestQuestion({ make, rng, at: { round, rounds }, slots, seen }));
  return drawn;
}

describe("pickTestQuestion", () => {
  const test = { recipe: { a: 3, b: 4, c: 3 } };

  it("arma 10 preguntas con la cantidad exacta de cada tipo, sin repetir", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const drawn = play(toyGame, test, seed);
      const kinds = drawn.map((d) => d.q.kind).sort();
      expect(kinds, `semilla ${seed}`).toEqual(["a", "a", "a", "b", "b", "b", "b", "c", "c", "c"]);
      expect(new Set(drawn.map((d) => signatureOf(d.q))).size).toBe(10);
      expect(drawn.every((d) => d.exact)).toBe(true);
    }
  });

  it("con un grupo acepta cualquiera de sus tipos", () => {
    const grouped = { recipe: { read: 4, c: 6 }, groups: { read: ["a", "b"] } };
    const drawn = play(toyGame, grouped, 5);
    expect(drawn.filter((d) => d.slot.id === "read")).toHaveLength(4);
    expect(drawn.filter((d) => ["a", "b"].includes(d.q.kind))).toHaveLength(4);
  });

  it("si un tipo no sale en una etapa, deja la casilla para una ronda posterior", () => {
    // `echo` solo sale desde la ronda 5, como en el teclado de «Eco en el mástil».
    const staged = (rng, at) => {
      const r = rng();
      const kind = at.round >= 5 && r < 0.4 ? "echo" : r < 0.7 ? "tap" : "name";
      return { kind, ask: `${kind}${Math.floor(rng() * 50)}` };
    };
    for (let seed = 1; seed <= 30; seed++) {
      const drawn = play(staged, { recipe: { tap: 4, name: 3, echo: 3 } }, seed);
      expect(drawn.slice(0, 4).every((d) => d.q.kind !== "echo")).toBe(true);
      expect(drawn.filter((d) => d.q.kind === "echo")).toHaveLength(3);
    }
  });

  it("si faltan combinaciones, afloja la repetición antes que quedarse sin pregunta", () => {
    const poor = () => ({ kind: "a", ask: "siempre la misma" });
    const drawn = play(poor, { recipe: { a: 10 } }, 1);
    expect(drawn).toHaveLength(10);
    expect(drawn[0].exact).toBe(true);
    expect(drawn.slice(1).every((d) => d.exact === false && d.slot?.id === "a")).toBe(true);
  });

  it("si ningún tipo de la receta sale, devuelve igual una pregunta", () => {
    const other = () => ({ kind: "z", ask: "otra" });
    const [first] = play(other, { recipe: { a: 10 } }, 1, 1);
    expect(first.q.kind).toBe("z");
    expect(first.slot).toBeNull();
  });

  it("sin receta no restringe nada", () => {
    const drawn = play(toyGame, undefined, 2);
    expect(drawn).toHaveLength(10);
  });
});
