// Lógica de «Enarmonía: mismo sonido, otro nombre» (O38): cada tecla negra tiene dos nombres, uno con sostenido y otro con
// bemol. Se reconocen los dos (C87): E#, B#, Cb y Fb no se preguntan (no aparecen en la Biblioteca). Sin DOM ni audio.
import { keysOf, pitchClass, positionsOf, TUNINGS } from "@saul-music/instruments";
import { buildChoices, pick } from "@saul-music/lo-kit";

/** Donde se busca: del traste 0 al 4 están las cinco teclas negras en guitarra y en bajo; una octava del teclado. */
export const FRETS = [0, 4];
export const KEYS = [60, 71];

/** Las cinco teclas negras: [con sostenido, con bemol]. */
export const BLACK_KEYS = [["C#", "Db"], ["D#", "Eb"], ["F#", "Gb"], ["G#", "Ab"], ["A#", "Bb"]];
export const NAMES = BLACK_KEYS.flat();

/** El otro nombre de una tecla negra: Eb → D#. */
export const twinOf = (name) => BLACK_KEYS.find((pair) => pair.includes(name)).find((n) => n !== name);

/** Los lugares de una nota en el instrumento, en el tramo del juego. */
export function placesOf(name, instrument) {
  if (instrument === "keyboard") return keysOf([name], KEYS).map((midi) => ({ midi }));
  return positionsOf([name], TUNINGS[instrument] ?? TUNINGS.guitar, FRETS);
}

const sign = (name) => (name.endsWith("#") ? "sostenido" : "bemol");
const pairText = (name) => {
  const twin = twinOf(name);
  return `${name} y ${twin} son el mismo sonido: ${name[0]} ${sign(name) === "sostenido" ? "subida" : "bajada"} medio tono es ${twin[0]} ${sign(twin) === "sostenido" ? "subida" : "bajada"} medio tono.`;
};

/** «Toca Eb» → la tecla de Eb (y de D#), en el instrumento. */
export function findQuestion(rng, instrument) {
  const name = pick(NAMES, rng);
  return { type: "find", instrument, name, twin: twinOf(name), places: placesOf(name, instrument), explain: pairText(name) };
}

/** «¿Qué otro nombre tiene Bb?» → A#. Los distractores son las letras vecinas: A, B y Ab. */
export function twinQuestion(rng, instrument) {
  const name = pick(NAMES, rng);
  const twin = twinOf(name);
  const opposite = (n) => `${n[0]}${n.endsWith("#") ? "b" : "#"}`;
  // La letra sin alteración (A, B) y la letra del otro nombre con el signo contrario (Ab); nunca E#, B#, Cb ni Fb.
  const distractors = [twin[0], name[0], opposite(twin), opposite(name)].filter((n) => !["E#", "B#", "Cb", "Fb"].includes(n) && n !== twin);
  const { choices, correct } = buildChoices(twin, distractors, rng);
  return { type: "twin", instrument, name, answer: twin, choices, correct, places: placesOf(name, instrument), explain: pairText(name) };
}

/** Una pregunta al azar: la mitad se toca y la otra mitad pide el otro nombre. */
export function makeQuestion(rng = Math.random, instrument = "guitar") {
  return rng() < 0.5 ? findQuestion(rng, instrument) : twinQuestion(rng, instrument);
}

/** ¿Dos nombres son el mismo sonido? (Para las pruebas y las lecciones.) */
export const sameSound = (a, b) => pitchClass(a) === pitchClass(b);
