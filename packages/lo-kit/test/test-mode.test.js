import { describe, expect, it } from "vitest";
import { forTest, kindOf, passMark, pickTestQuestion, scoreByLesson, signatureOf, slotsOf } from "../src/test-mode.js";

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);

describe("la prueba", () => {
  it("se aprueba con 14 de 20, sin que el decimal flotante lo mueva", () => {
    expect(passMark(20)).toBe(14);
    expect(passMark(10)).toBe(7);
    expect(passMark(5)).toBe(4);
  });

  it("quita el sonido que es una pista y lo deja donde hay que escuchar para responder", () => {
    const sound = { onShow: () => 0, replay: { label: "▶" }, onAnswer: () => 0, extras: [{}] };
    const seen = forTest({ kind: "tap", ask: "x", ...sound });
    expect([seen.onShow, seen.replay, seen.onAnswer, seen.extras]).toEqual([undefined, undefined, undefined, undefined]);
    const heard = forTest({ kind: "ear", ask: "x", ...sound });
    expect(heard.onShow).toBe(sound.onShow);
    expect(heard.replay).toBe(sound.replay);
    expect([heard.onAnswer, heard.extras]).toEqual([undefined, undefined]); // sonarían la respuesta
  });

  it("cuenta los aciertos de cada lección, de 0 a 2", () => {
    expect(scoreByLesson(["a", "b", "c"], [true, true, false, true, false, false])).toEqual({ a: 2, b: 1, c: 0 });
  });

  it("kindOf marca la pregunta con el tipo de su generador y la devuelve", () => {
    const q = { ask: "x" };
    expect(kindOf({ type: "find" }, q)).toBe(q);
    expect(q.kind).toBe("find");
  });
});

describe("slotsOf", () => {
  it("cada tipo de la receta sale una vez, para que las dos preguntas sean distintas", () => {
    const slots = slotsOf({ recipe: { a: 3, read: 7 }, groups: { read: ["split", "order"] } });
    expect(slots.map((s) => [s.id, s.left, [...s.kinds]])).toEqual([["a", 1, ["a"]], ["read", 1, ["split", "order"]]]);
  });

  it("un juego con un solo tipo da las dos de ese tipo", () => {
    expect(slotsOf({ recipe: { a: 10 } })[0].left).toBe(2);
    expect(slotsOf(undefined)).toEqual([]);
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

function play(make, test, seed = 3, rounds = 2) {
  const rng = seeded(seed);
  const slots = slotsOf(test);
  const seen = new Set();
  const drawn = [];
  for (let round = 1; round <= rounds; round++) drawn.push(pickTestQuestion({ make, rng, at: { round, rounds }, slots, seen }));
  return drawn;
}

describe("pickTestQuestion", () => {
  it("da dos preguntas distintas y de tipos distintos", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const drawn = play(toyGame, { recipe: { a: 3, b: 4, c: 3 } }, seed);
      expect(new Set(drawn.map((d) => d.q.kind)).size, `semilla ${seed}`).toBe(2);
      expect(drawn.every((d) => d.exact)).toBe(true);
    }
  });

  it("de un grupo sale solo uno de sus tipos", () => {
    const drawn = play(toyGame, { recipe: { read: 4, c: 6 }, groups: { read: ["a", "b"] } }, 5);
    expect(drawn.map((d) => d.slot.id).sort()).toEqual(["c", "read"]);
  });

  it("si faltan combinaciones, afloja la repetición antes que quedarse sin pregunta", () => {
    const drawn = play(() => ({ kind: "a", ask: "siempre la misma" }), { recipe: { a: 10 } }, 1);
    expect(drawn.map((d) => d.exact)).toEqual([true, false]);
  });

  it("si ningún tipo de la receta sale, devuelve igual una pregunta", () => {
    const [first] = play(() => ({ kind: "z", ask: "otra" }), { recipe: { a: 10 } }, 1, 1);
    expect(first.q.kind).toBe("z");
    expect(first.slot).toBeNull();
  });
});
