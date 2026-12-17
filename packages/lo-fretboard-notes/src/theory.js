// Lógica de «Eco en el mástil» (O39): las notas de todo el mástil (o del teclado), por etapas. Sin DOM ni audio: se prueba sola.
// Tres preguntas: «toca G en la 4ª cuerda» (por su nombre, sin marca), «¿qué nota es?» (un lugar marcado) y el eco (una nota
// marcada sin nombre: tócala en otra cuerda, o en la otra octava del teclado).
// Etapas de la partida: 1) notas naturales, trastes 0 a 5 (en el teclado, una octava); 2) naturales, trastes 0 a 12 (dos
// octavas); 3) también sostenidos y bemoles.
import { BASS_TUNING, chroma, GUITAR_TUNING, isNote, midiAt, noteName, ordinal, stringsOf } from "@saul-music/instruments";

export const ROUNDS = 10;
export const OPEN_STRINGS = GUITAR_TUNING;
export const TUNINGS = { guitar: GUITAR_TUNING, bass: BASS_TUNING };

export const NATURALS = ["C", "D", "E", "F", "G", "A", "B"];
/** Las cinco teclas negras con sus dos nombres (lección 3, «Enarmonía»). */
export const BLACKS = [["C#", "Db"], ["D#", "Eb"], ["F#", "Gb"], ["G#", "Ab"], ["A#", "Bb"]];

/** La etapa de una ronda (desde 1): las 4 primeras de cada 10, las 3 siguientes y las 3 últimas. */
export function stageOf(round = 1, rounds = ROUNDS) {
  const at = (round - 1) / rounds;
  return at < 0.4 ? 1 : at < 0.7 ? 2 : 3;
}

/** El tramo de cada etapa: trastes en guitarra y bajo, teclas en el teclado (una octava y después dos). */
export const FRETS = { 1: [0, 5], 2: [0, 12], 3: [0, 12] };
export const KEYS = { 1: [60, 71], 2: [48, 71], 3: [48, 71] };

/** La octava (1 o 2) de una tecla en el tramo, y el tramo de una octava. */
export const octaveOf = (midi, keys) => Math.floor((midi - keys[0]) / 12) + 1;
export const octaveZone = (n, keys) => [keys[0] + (n - 1) * 12, keys[0] + n * 12 - 1];

const isBlack = (midi) => [1, 3, 6, 8, 10].includes(chroma(midi));
/** El otro nombre de una tecla negra (C# ↔ Db); una natural no tiene. */
export const twinOf = (name) => BLACKS.find((pair) => pair.includes(name))?.find((n) => n !== name) ?? null;

/** Cómo se escribe una altura: natural tal cual; negra con sostenido o con bemol, según `flat`. */
export const spell = (midi, flat = false) => (isBlack(midi) ? BLACKS.find(([s]) => isNote(s, midi))[flat ? 1 : 0] : noteName(midi));

/** Todos los lugares de una cuerda en un tramo, del traste más bajo al más alto. */
const placesOn = (tuning, string, [from, to]) => Array.from({ length: to - from + 1 }, (_, i) => ({ string, fret: from + i, midi: midiAt(tuning, string, from + i) }));

/** Los lugares de una nota en una cuerda, dentro del tramo. */
export const placesOf = (name, tuning, string, frets) => placesOn(tuning, string, frets).filter((p) => isNote(name, p.midi));

/** Qué notas entran en la etapa: naturales (1 y 2) o las doce (3, la mitad de las veces una negra). */
const allowed = (stage) => (midi) => stage === 3 || !isBlack(midi);

/**
 * El camino por una cuerda desde el aire hasta un traste, por las naturales: «En la 4ª cuerda, desde D al aire: E en el 2, F en
 * el 3 y G en el 5». Una negra cierra el camino un traste después de la natural de abajo (siempre hay una).
 */
export function walk(tuning, string, fret, name) {
  if (fret === 0) return `${name} es la ${ordinal(string)} cuerda al aire`;
  const target = midiAt(tuning, string, fret);
  const steps = placesOn(tuning, string, [1, fret]).filter((p) => !isBlack(p.midi)).map((p) => `${noteName(p.midi)} en el ${p.fret}`);
  if (isBlack(target)) steps.push(`${name} en el ${fret}, un traste después de ${noteName(target - 1)}`);
  const text = steps.length > 1 ? `${steps.slice(0, -1).join(", ")} y ${steps.at(-1)}` : steps[0];
  return `En la ${ordinal(string)} cuerda, desde ${noteName(tuning[string])} al aire: ${text}`;
}

/** Dónde está cada nota en el teclado, por los grupos de teclas negras, con su verbo: «está entre…», «es la 1ª negra…». */
const LANDMARK = {
  0: "está justo a la izquierda del grupo de dos negras",
  1: "es la 1ª negra del grupo de dos",
  2: "está entre las dos negras del grupo de dos",
  3: "es la 2ª negra del grupo de dos",
  4: "está justo a la derecha del grupo de dos negras",
  5: "está justo a la izquierda del grupo de tres negras",
  6: "es la 1ª negra del grupo de tres",
  7: "está entre la 1ª y la 2ª negra del grupo de tres",
  8: "es la 2ª negra del grupo de tres",
  9: "está entre la 2ª y la 3ª negra del grupo de tres",
  10: "es la 3ª negra del grupo de tres",
  11: "está justo a la derecha del grupo de tres negras",
};
export const landmark = (midi) => LANDMARK[chroma(midi)];

/** Relación de altura entre dos lugares, en palabras. */
export function octaveRelation(fromMidi, toMidi) {
  const diff = toMidi - fromMidi;
  if (diff === 0) return "el mismo sonido exacto (unísono)";
  const n = Math.abs(diff) / 12;
  const dir = diff > 0 ? "más aguda" : "más grave";
  return n === 1 ? `la misma nota, una octava ${dir}` : `la misma nota, ${n} octavas ${dir}`;
}

/** «en el traste 5», «al aire y en el traste 12», «en los trastes 3 y 15». */
export function fretsText(frets) {
  const parts = frets.map((f) => (f === 0 ? "al aire" : null));
  const fretted = frets.filter((f) => f > 0);
  const open = parts.includes("al aire");
  const tail = fretted.length === 0 ? "" : fretted.length === 1 ? `en el traste ${fretted[0]}` : `en los trastes ${fretted.slice(0, -1).join(", ")} y ${fretted.at(-1)}`;
  return open ? (tail ? `al aire y ${tail}` : "al aire") : tail;
}

/** Tres alternativas vecinas de una nota (a uno, dos o tres medios tonos), escritas como la etapa lo pide. */
function nameChoices(rng, midi, stage, flat) {
  const name = spell(midi, flat);
  const near = [1, -1, 2, -2, 3, -3, 4, -4]
    .map((d) => midi + d)
    .filter(allowed(stage))
    .map((m) => spell(m, flat))
    .filter((n, i, all) => n !== name && n !== twinOf(name) && all.indexOf(n) === i);
  // Las dos más cercanas y una al azar entre las demás: no se adivina por distancia.
  const picked = [near[0], near[1], near[2 + Math.floor(rng() * Math.min(3, near.length - 2))]];
  const choices = [name, ...picked];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return { choices, correct: choices.indexOf(name) };
}

/** Un lugar al azar de la etapa: cuerda y traste (o tecla) con una nota permitida; en la etapa 3, la mitad de las veces negra. */
function pickPlace(rng, instrument, stage, { string } = {}) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const wantBlack = stage === 3 && rng() < 0.5;
  const fits = (p) => allowed(stage)(p.midi) && (!wantBlack || isBlack(p.midi));
  if (instrument === "keyboard") {
    const [from, to] = KEYS[stage];
    return { midi: pick(Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((m) => fits({ midi: m }))) };
  }
  const tuning = TUNINGS[instrument];
  const strings = string ? [string] : stringsOf(tuning);
  return pick(strings.flatMap((s) => placesOn(tuning, s, FRETS[stage])).filter(fits));
}

/**
 * Una pregunta al azar para la ronda.
 * @param {() => number} rng  generador en [0, 1); se inyecta para poder probar
 * @param {"guitar"|"keyboard"|"bass"} [instrument]
 * @param {{ round?: number, rounds?: number }} [at]  la ronda de la partida (desde 1)
 */
export function makeQuestion(rng = Math.random, instrument = "guitar", { round = 1, rounds = ROUNDS } = {}) {
  const stage = stageOf(round, rounds);
  const keys = instrument === "keyboard";
  const flat = rng() < 0.5; // cómo se escribe una negra en esta pregunta (las dos formas valen, lección 3)
  const r = rng();
  // En el teclado de una octava no hay eco: no hay otra octava donde buscar.
  const type = keys && stage === 1 ? (r < 0.55 ? "tap" : "name") : r < 0.4 ? "tap" : r < 0.7 ? "name" : "echo";
  const base = { type, instrument, stage, frets: FRETS[stage], keys: KEYS[stage] };
  if (keys) return keyboardQuestion(rng, base, flat);
  const tuning = TUNINGS[instrument];
  const strings = stringsOf(tuning);
  const place = pickPlace(rng, instrument, stage);
  const name = spell(place.midi, flat);
  if (type === "tap") {
    // «Toca G en la 4ª cuerda»: la nota de un lugar al azar, buscada en su cuerda (vale cualquier traste de esa cuerda).
    const answers = placesOf(name, tuning, place.string, base.frets);
    const also = answers.length > 1 ? `; también ${fretsText(answers.slice(1).map((p) => p.fret))}` : "";
    return { ...base, name, string: place.string, answers, explain: `${walk(tuning, place.string, answers[0].fret, name)}${also}.` };
  }
  // El eco: la misma nota en otra cuerda donde esté dentro del tramo (si no hay, la pregunta pasa a «¿qué nota es?»).
  const others = strings.filter((s) => s !== place.string && placesOf(name, tuning, s, base.frets).length > 0);
  if (type === "name" || others.length === 0) {
    return { ...base, type: "name", name, place, ...nameChoices(rng, place.midi, stage, flat), explain: `${walk(tuning, place.string, place.fret, name)}.` };
  }
  const string = others[Math.floor(rng() * others.length)];
  const answers = placesOf(name, tuning, string, base.frets);
  return {
    ...base, name, place, string, answers,
    explain: `La marcada es ${name} (${ordinal(place.string)} cuerda, ${place.fret === 0 ? "al aire" : `traste ${place.fret}`}). En la ${ordinal(string)} cuerda está ${fretsText(answers.map((p) => p.fret))}.`,
  };
}

function keyboardQuestion(rng, base, flat) {
  const { stage, type } = base;
  const two = stage > 1;
  const place = pickPlace(rng, "keyboard", stage);
  const name = spell(place.midi, flat);
  const octave = octaveOf(place.midi, base.keys);
  if (type === "tap") {
    // «Toca G» (una octava) o «Toca G en la 2ª octava» (dos).
    return { ...base, name, octave: two ? octave : null, answers: [place], explain: `${name} ${landmark(place.midi)}.` };
  }
  if (type === "name") return { ...base, name, place, ...nameChoices(rng, place.midi, stage, flat), explain: `Es ${name}: ${landmark(place.midi).replace(/^(está|es) /, "")}.` };
  const target = octave === 1 ? 2 : 1;
  const answer = { midi: place.midi + (target > octave ? 12 : -12) };
  return {
    ...base, name, place, octave: target, answers: [answer],
    explain: `La marcada es ${name}, que ${landmark(place.midi)}. En la ${ordinal(target)} octava está en el mismo lugar del dibujo, doce teclas más ${target > octave ? "arriba" : "abajo"}.`,
  };
}

