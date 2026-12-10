// Lógica del OA «La misma nota en otra cuerda». Sin DOM ni audio: se prueba sola.
// Con el instrumento (O30): en la guitarra y el bajo, la misma nota en otra cuerda; en el teclado, en la otra octava.
import { BASS_TUNING } from "@saul-music/lo-kit";
import { Note } from "tonal";

/** Afinación estándar de la guitarra, por número de cuerda (1 = la más aguda). Valores MIDI. */
export const OPEN_STRINGS = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
/** Las cuerdas de cada instrumento de cuerdas (el bajo: E1 A1 D2 G2). */
export const TUNINGS = { guitar: OPEN_STRINGS, bass: BASS_TUNING };
/** El teclado del juego: dos octavas, de C3 a B4. La 1ª octava es la de la izquierda (más grave). */
export const KEYS = { from: 48, to: 71, octave: 12 };

const LATIN = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };

/** Número MIDI de una posición (cuerda, traste). */
export function midiAt(string, fret, tuning = OPEN_STRINGS) {
  return tuning[string] + fret;
}

/**
 * Nombre de la nota en clave americana (C, D, E, …), con sostenidos.
 * La clave americana es la notación de todos los OA: es la que se usa en todo el mundo.
 */
export function noteName(midi) {
  return Note.pitchClass(Note.fromMidiSharps(midi)); // "A", "C#"
}

/** Cómo se dice la nota en español (forma latina), solo como apoyo hablado: «La», «Do sostenido». */
export function spokenName(midi) {
  const pc = noteName(midi);
  return LATIN[pc[0]] + (pc.includes("#") ? " sostenido" : "");
}

/** Trastes de `string` (0..maxFret) donde suena la misma nota (misma clase de altura). */
export function positionsOf(midi, string, maxFret = 12, tuning = OPEN_STRINGS) {
  const chroma = midi % 12;
  const out = [];
  for (let fret = 0; fret <= maxFret; fret++) {
    if (midiAt(string, fret, tuning) % 12 === chroma) out.push(fret);
  }
  return out;
}

/** ¿Es correcta la respuesta? Vale cualquier octava de la misma nota (en el teclado, la tecla de la octava pedida). */
export function isCorrect(question, answer) {
  if (question.instrument === "keyboard") return question.answers.includes(answer);
  return midiAt(question.target, answer, question.tuning ?? OPEN_STRINGS) % 12 === question.midi % 12;
}

/** La octava del teclado del juego (1 o 2) de una tecla, y el tramo de teclas de una octava. */
export const octaveOf = (midi) => (midi < KEYS.from + KEYS.octave ? 1 : 2);
export const octaveZone = (n) => [KEYS.from + (n - 1) * KEYS.octave, KEYS.from + n * KEYS.octave - 1];

/** Relación de altura entre la nota mostrada y la respuesta, en palabras. */
export function octaveRelation(fromMidi, toMidi) {
  const diff = toMidi - fromMidi;
  if (diff === 0) return "el mismo sonido exacto (unísono)";
  const n = Math.abs(diff) / 12;
  const dir = diff > 0 ? "más aguda" : "más grave";
  return n === 1 ? `la misma nota, una octava ${dir}` : `la misma nota, ${n} octavas ${dir}`;
}

/**
 * Arma una pregunta al azar, con las 12 notas (sostenidos incluidos: este OA exige haber pasado
 * el de intervalos y alteraciones).
 * @param {() => number} rng  generador en [0, 1); se inyecta para poder probar
 * @param {{maxFret?: number}} opts
 */
export function makeQuestion(rng = Math.random, { maxFret = 12, instrument = "guitar" } = {}) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (instrument === "keyboard") {
    // Una tecla en una octava; se busca la misma nota en la otra.
    const midi = KEYS.from + Math.floor(rng() * (KEYS.to - KEYS.from + 1));
    const source = octaveOf(midi);
    const target = source === 1 ? 2 : 1;
    return { instrument, midi, source, target, zone: octaveZone(target), answers: [midi + (target > source ? 12 : -12)] };
  }
  const tuning = TUNINGS[instrument] ?? OPEN_STRINGS;
  const strings = Object.keys(tuning).map(Number).sort((a, b) => a - b);
  const candidates = [];
  for (const s of strings) {
    for (let f = 0; f <= maxFret; f++) {
      candidates.push([s, f]);
    }
  }
  const [source, fret] = pick(candidates);
  const midi = midiAt(source, fret, tuning);
  const target = pick(strings.filter((s) => s !== source));
  return { instrument: tuning === OPEN_STRINGS ? "guitar" : instrument, tuning, source, fret, midi, target, answers: positionsOf(midi, target, maxFret, tuning) };
}
