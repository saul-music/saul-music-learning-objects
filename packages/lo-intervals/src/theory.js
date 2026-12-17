// Lógica de «Ladrillos de la armonía» (O38): medio tono, tono e intervalos, en tu instrumento y de oído. Sin DOM ni audio.
// Las notas de partida son naturales; las que no lo son se escriben con sostenido (el otro nombre llega en «Enarmonía»).
import { keysIn, noteName, positionsIn, TUNINGS } from "@saul-music/instruments";
import { buildChoices, pick } from "@saul-music/lo-kit";

/** Los trastes del juego (guitarra y bajo) y el teclado: de C4 a C5, para que quepa la octava. */
export const FRETS = [0, 5];
export const KEYS = [60, 72];

/** Las distancias de la lección: los ladrillos con que se arman los acordes. */
export const INTERVALS = [
  { id: "half", name: "medio tono", semis: 1 },
  { id: "whole", name: "tono", semis: 2 },
  { id: "m3", name: "3ª menor", semis: 3 },
  { id: "M3", name: "3ª mayor", semis: 4 },
  { id: "P5", name: "5ª justa", semis: 7 },
  { id: "P8", name: "octava", semis: 12 },
];
/** Las que se reconocen de oído, siempre en este orden (las teclas 1 a 4 no cambian de sentido). */
export const EAR = INTERVALS.filter((i) => ["m3", "M3", "P5", "P8"].includes(i.id));

const NATURAL = new Set([0, 2, 4, 5, 7, 9, 11]);
const isNatural = (midi) => NATURAL.has(((midi % 12) + 12) % 12);

/** Todos los lugares del instrumento en el tramo del juego: { string, fret, midi } en el mástil, { midi } en el teclado. */
export function placesIn(instrument) {
  if (instrument === "keyboard") return keysIn(KEYS).map((midi) => ({ midi }));
  return positionsIn(TUNINGS[instrument] ?? TUNINGS.guitar, FRETS);
}

/** Los pasos cromáticos de un sonido a otro: «A → A# → B». */
export function chromaticSteps(from, to) {
  const dir = to >= from ? 1 : -1;
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => noteName(from + i * dir));
}

/** El lugar vecino en el mástil: la misma cuerda, tantos trastes más allá; en el teclado, la tecla. */
function shifted(place, semis) {
  return place.string ? { string: place.string, fret: place.fret + semis, midi: place.midi + semis } : { midi: place.midi + semis };
}
const inRange = (place) => (place.string ? place.fret >= FRETS[0] && place.fret <= FRETS[1] : place.midi >= KEYS[0] && place.midi <= KEYS[1]);
const unit = (instrument) => (instrument === "keyboard" ? "la tecla vecina" : "el traste vecino");

/**
 * «Toca medio tono arriba de E» → F, en el instrumento. La partida es un lugar marcado y vale el mismo sonido (la misma
 * altura) en cualquier lugar; en el mástil siempre hay uno en la misma cuerda.
 */
export function stepQuestion(rng, instrument) {
  const semis = rng() < 0.6 ? 1 : 2;
  const up = rng() < 0.6;
  const all = placesIn(instrument);
  const d = up ? semis : -semis;
  const start = pick(all.filter((p) => isNatural(p.midi) && inRange(shifted(p, d))), rng);
  const target = start.midi + d;
  const from = noteName(start.midi);
  const to = noteName(target);
  const size = semis === 1 ? "Medio tono" : "Un tono";
  const where = up ? "arriba" : "abajo";
  // Medio tono entre dos naturales: E-F o B-C, donde no hay tecla negra.
  const noBlack = semis === 1 && isNatural(target);
  const explain = semis === 1
    ? `${size} ${where} de ${from} es ${to}: ${unit(instrument)}.${noBlack ? ` Entre ${up ? from : to} y ${up ? to : from} no hay tecla negra.` : ""}`
    : `${size} ${where} de ${from} es ${to}: dos medios tonos (${chromaticSteps(start.midi, target).join(" → ")}).`;
  return {
    type: "step", instrument, semis, up, start, from, to, target,
    answers: all.filter((p) => p.midi === target),
    explain,
  };
}

/** «¿Cuántos medios tonos hay de A a C#?» → 4, con las dos notas marcadas (en el mástil, en la misma cuerda). */
export function countQuestion(rng, instrument) {
  const semis = 1 + Math.floor(rng() * 5);
  const start = pick(placesIn(instrument).filter((p) => isNatural(p.midi) && inRange(shifted(p, semis))), rng);
  const end = shifted(start, semis);
  const steps = chromaticSteps(start.midi, end.midi);
  const answer = String(semis);
  // Las tres cuentas más cercanas, entre 1 y 7: siempre cuatro alternativas.
  const others = [1, 2, 3, 4, 5, 6, 7].filter((n) => n !== semis).sort((a, b) => Math.abs(a - semis) - Math.abs(b - semis) || a - b).slice(0, 3).map(String);
  const { choices, correct } = buildChoices(answer, others, rng);
  const along = instrument === "keyboard" ? "cuenta cada tecla, blanca o negra" : "un traste es medio tono";
  return {
    type: "count", instrument, semis, start, end, from: steps[0], to: steps.at(-1), steps, answer, choices, correct,
    explain: `De ${steps[0]} a ${steps.at(-1)} hay ${semis} ${semis === 1 ? "medio tono" : "medios tonos"} (${along}): ${steps.join(" → ")}.`,
  };
}

/** De todos los lugares con ese sonido, el más cercano a la partida (el que la mano alcanza). */
function nearest(start, candidates) {
  if (!start.string) return candidates[0];
  const dist = (q) => Math.abs(q.fret - start.fret) * 2 + Math.abs(q.string - start.string);
  return [...candidates].sort((a, b) => dist(a) - dist(b))[0];
}

/** «¿Qué intervalo suena?» → 3ª mayor. Las dos notas son naturales; al responder se ven en el instrumento. */
export function earQuestion(rng, instrument) {
  const it = pick(EAR, rng);
  const all = placesIn(instrument);
  const has = (midi) => all.some((q) => q.midi === midi);
  const start = pick(all.filter((p) => isNatural(p.midi) && isNatural(p.midi + it.semis) && has(p.midi + it.semis)), rng);
  const end = nearest(start, all.filter((q) => q.midi === start.midi + it.semis));
  const from = noteName(start.midi);
  const to = noteName(end.midi);
  return {
    type: "ear", instrument, interval: it.id, semis: it.semis, start, end, from, to,
    answer: it.name, choices: EAR.map((i) => i.name), correct: EAR.indexOf(it),
    explain: `De ${from} a ${to} hay ${it.semis} medios tonos: es una ${it.name}.`,
  };
}

/** Una pregunta al azar: 4 de cada 10 se tocan, 3 cuentan y 3 son de oído. */
export function makeQuestion(rng = Math.random, instrument = "guitar") {
  const r = rng();
  if (r < 0.4) return stepQuestion(rng, instrument);
  if (r < 0.7) return countQuestion(rng, instrument);
  return earQuestion(rng, instrument);
}
