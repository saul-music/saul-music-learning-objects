// Modo prueba de un juego de alternativas (C95): 10 preguntas fijas por «receta», sin repetir, sin pistas ni bono, que
// responde si se aprobó (7 de 10). Lógica pura: se prueba sola. El OA solo declara su receta en `metadata.test`:
//
//   "test": { "recipe": { "find": 3, "toSpoken": 2, "read": 3 }, "groups": { "read": ["split", "order", "next"] } }
//
// Cada clave de `recipe` es el `kind` de una pregunta (el `type` de su generador) o el nombre de un grupo de `kinds`.

export const TEST_ROUNDS = 10;

/** Marca la pregunta armada con el `kind` de su generador (el `type` de la teoría), para la receta de la prueba. */
export const kindOf = (t, q) => Object.assign(q, { kind: t.type });
/** Parte de aciertos que homologa una lección: 7 de 10. */
export const TEST_PASS = 0.7;

/** Cuántos aciertos hacen falta para aprobar una prueba de `rounds` preguntas. */
export const passMark = (rounds = TEST_ROUNDS) => Math.ceil(rounds * TEST_PASS - 1e-9);

/** Lo que pide cada casilla de la receta: `{ id, kinds: Set, left }`. */
export function slotsOf(test) {
  const recipe = test?.recipe ?? {};
  const groups = test?.groups ?? {};
  return Object.entries(recipe).map(([id, n]) => ({ id, kinds: new Set(groups[id] ?? [id]), left: n }));
}

/** ¿La receta suma las preguntas de la prueba? */
export const recipeTotal = (test) => Object.values(test?.recipe ?? {}).reduce((s, n) => s + n, 0);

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
