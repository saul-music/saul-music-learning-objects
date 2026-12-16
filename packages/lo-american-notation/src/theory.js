// Lógica de «Do es C»: pasar de la clave americana a la latina y al revés, y encontrar la nota en el instrumento (O37). Sin DOM
// ni audio.
import { keysOf, positionsOf, TUNINGS } from "@saul-music/instruments";
import { buildChoices, LETTERS, pick, spoken } from "@saul-music/lo-kit";
import { Note } from "tonal";

/** Donde se busca la nota: las cuerdas del traste 0 al 3 (ahí están las siete naturales) o una octava del teclado. */
export const FIND_FRETS = [0, 3];
/** Donde se muestra una nota con alteración: del traste 0 al 4 están las doce, en guitarra y en bajo. */
export const SHOW_FRETS = [0, 4];
export const KEYS = [60, 71];

const NATURALS = LETTERS;
const SHARPS = ["C#", "D#", "F#", "G#", "A#"];
const FLATS = ["Db", "Eb", "Gb", "Ab", "Bb"];
// Las naturales pesan el doble: son la base; las alteradas aparecen, pero menos.
const POOL = [...NATURALS, ...NATURALS, ...SHARPS, ...FLATS];
const ALL = [...NATURALS, ...SHARPS, ...FLATS];

/** MIDI de la nota en la 4ª octava (para dibujarla y oírla). */
export const midiOf = (name) => Note.midi(`${name}4`);

/** La misma letra con la alteración contraria o sin ella: los distractores más útiles. */
function sameLetter(name) {
  const l = name[0];
  return [l, `${l}#`, `${l}b`].filter((n) => n !== name);
}

/** «G» → «¿Cómo se dice?» → «Sol». */
export function toSpokenQuestion(rng) {
  const name = pick(POOL, rng);
  const distractors = [...sameLetter(name), ...ALL].map(spoken);
  const { choices, correct } = buildChoices(spoken(name), distractors, rng);
  return { type: "toSpoken", name, choices, correct, explain: `${name} se dice ${spoken(name)}.` };
}

/** «Sol» → «¿Cómo se escribe?» → «G». */
export function toLetterQuestion(rng) {
  const name = pick(POOL, rng);
  const { choices, correct } = buildChoices(name, [...sameLetter(name), ...ALL], rng);
  return { type: "toLetter", name, choices, correct, explain: `${spoken(name)} se escribe ${name}.` };
}

/** «¿Qué letra viene después de G?» → «A»: el alfabeto musical da la vuelta. */
export function nextLetterQuestion(rng) {
  const i = Math.floor(rng() * 7);
  const forward = rng() < 0.6;
  const name = LETTERS[i];
  const answer = LETTERS[(i + (forward ? 1 : 6)) % 7];
  const { choices, correct } = buildChoices(answer, LETTERS, rng);
  const wraps = (forward && name === "G") || (!forward && name === "A");
  const explain = wraps
    ? `${forward ? "Después de G vuelve A" : "Antes de A viene G"}: el alfabeto musical tiene solo 7 letras, de A a G, y da la vuelta.`
    : `${forward ? `Después de ${name} viene ${answer}` : `Antes de ${name} viene ${answer}`} (${spoken(name)} → ${spoken(answer)}).`;
  return { type: "nextLetter", name, forward, answer, choices, correct, explain };
}

/** Los lugares de una nota en el tramo del instrumento: `{ string, fret, midi }` en el mástil, `{ midi }` en el teclado. */
export function placesOf(name, instrument = "guitar", frets = FIND_FRETS) {
  if (instrument === "keyboard") return keysOf([name], KEYS).map((midi) => ({ midi }));
  return positionsOf([name], TUNINGS[instrument] ?? TUNINGS.guitar, frets);
}

/** «Toca C en tu guitarra»: solo notas naturales, que están todas en el tramo. */
export function findQuestion(rng, instrument = "guitar") {
  const name = pick(LETTERS, rng);
  const places = placesOf(name, instrument);
  return { type: "find", name, instrument, places, explain: `${name} se dice ${spoken(name)}.` };
}

/**
 * Una pregunta al azar: 4 de cada 10 piden encontrar la nota en el instrumento; el resto, de letra a nombre, de nombre a letra
 * y el orden de las letras, en partes iguales.
 */
export function makeQuestion(rng = Math.random, instrument = "guitar") {
  const r = rng();
  if (r < 0.4) return findQuestion(rng, instrument);
  if (r < 0.6) return toSpokenQuestion(rng);
  if (r < 0.8) return toLetterQuestion(rng);
  return nextLetterQuestion(rng);
}
