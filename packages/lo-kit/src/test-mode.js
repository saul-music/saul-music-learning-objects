// La prueba de curso (O58, C101): 20 preguntas, 2 de cada lección, que se aprueba con el 70 %. Lógica pura: se prueba sola.
// Cada juego declara en `metadata.test` qué tipos de pregunta sirven para evaluar su lección (O57):
//
//   "test": { "recipe": { "find": 3, "toSpoken": 2, "read": 3 }, "groups": { "read": ["split", "order", "next"] } }
//
// Cada clave de `recipe` es el `kind` de una pregunta (el `type` de su generador) o el nombre de un grupo de `kinds`.

export const PER_LESSON = 2;
/** En qué momento de la subida del juego se saca cada pregunta: una de la mitad y una del final. */
export const TEST_STAGES = [{ round: 6, rounds: 10 }, { round: 10, rounds: 10 }];

/** Marca la pregunta armada con el `kind` de su generador (el `type` de la teoría), para la receta de la prueba. */
export const kindOf = (t, q) => Object.assign(q, { kind: t.type });
/** Parte de aciertos que aprueba un curso: 14 de 20. */
export const TEST_PASS = 0.7;

/** Cuántos aciertos hacen falta para aprobar una prueba de `rounds` preguntas. */
export const passMark = (rounds) => Math.ceil(rounds * TEST_PASS - 1e-9);

/** Las preguntas en que hay que escuchar para responder: conservan su sonido. En las demás es una pista y se quita. */
export const LISTEN_KINDS = new Set(["ear", "ear-function", "dictate", "progression", "third"]);

/** La pregunta como va en la prueba: sin pistas de sonido, y sin las que delatan la respuesta al contestar. */
export function forTest(q) {
  const listen = LISTEN_KINDS.has(q.kind ?? q.type);
  return { ...q, onAnswer: undefined, extras: undefined, ...(listen ? {} : { onShow: undefined, replay: undefined }) };
}

/** Los tipos que pide la receta, uno por casilla: así las dos preguntas de una lección son de tipos distintos. */
export function slotsOf(test) {
  const ids = Object.keys(test?.recipe ?? {});
  const each = ids.length === 1 ? PER_LESSON : 1; // un juego con un solo tipo de pregunta da las dos de ese tipo
  return ids.map((id) => ({ id, kinds: new Set(test.groups?.[id] ?? [id]), left: each }));
}

/** Los aciertos de cada lección, a partir de las respuestas en orden: `{ id: 0 a 2 }`. */
export const scoreByLesson = (ids, results) =>
  Object.fromEntries(ids.map((id, i) => [id, results.slice(i * PER_LESSON, (i + 1) * PER_LESSON).filter(Boolean).length]));

/** Huella de una pregunta para no repetirla en la misma partida (texto de la tarjeta y de las alternativas). */
export function signatureOf(q) {
  const text = (c) => (typeof c === "string" ? c : c?.text ?? "");
  return [q.kind ?? q.type ?? "", q.eyebrow ?? "", typeof q.big === "string" ? q.big : "", typeof q.ask === "string" ? q.ask : "",
    (q.choices ?? []).map(text).join("|"), q.answerOn ? "toca" : ""].join("¦");
}

/**
 * Saca la pregunta de una ronda: llama al generador del juego hasta que salga un `kind` que la receta aún pide y que no
 * se haya visto. Si no sale (una etapa que no genera ese `kind`, o muy pocas combinaciones), afloja primero la
 * repetición y después la receta, para que la partida nunca se quede sin pregunta.
 * @returns {{ q: object, slot: object|null, exact: boolean }}
 */
export function pickTestQuestion({ make, rng, at, slots, seen, tries = 300 }) {
  let fallback = null;
  for (let i = 0; i < tries; i++) {
    const q = make(rng, at);
    const slot = slots.find((s) => s.left > 0 && s.kinds.has(q.kind ?? q.type));
    if (!slot) continue;
    const sig = signatureOf(q);
    if (!seen.has(sig)) {
      slot.left -= 1;
      seen.add(sig);
      return { q, slot, exact: true };
    }
    fallback ??= { q, slot };
  }
  if (fallback) {
    fallback.slot.left -= 1;
    return { ...fallback, exact: false };
  }
  const q = make(rng, at);
  seen.add(signatureOf(q));
  return { q, slot: null, exact: false };
}
