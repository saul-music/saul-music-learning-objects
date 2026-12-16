// Lógica de «Escalera del acorde» (O41): el arpegio 1ª – 3ª – 5ª – 8ª de los acordes mayores y menores, en tu instrumento.
// Sin DOM ni audio: se prueba sola. Tres preguntas: «Arma el arpegio de D» (cuatro toques en orden), «Toca la 3ª de D» (la raíz
// marcada, un toque) y «¿Qué paso es?» (la raíz y otra nota marcadas, cuatro alternativas).
// Los acordes salen por etapas, de los que más usa la Biblioteca a los que menos (C87): ya no se sortean las 12 raíces por igual.
import { BASS_TUNING, GUITAR_TUNING, isNote, keysIn, positionsIn } from "@saul-music/instruments";
import { pick } from "@saul-music/lo-kit";
import { Note } from "tonal";

export const ROUNDS = 10;
export const STEPS = [1, 3, 5, 8];
const SEMIS = { major: [0, 4, 7, 12], minor: [0, 3, 7, 12] };

/**
 * Los acordes de cada etapa (C87). Medido en los 100 temas de la publicación `20261216-030649-f8ec`, versión Simplificada:
 * G en 65 temas, A y D en 53, C en 52, Em en 46, E en 42, Am en 39 (etapa 1); F en 41, Bm en 40, Dm en 31, B en 29 (etapa 2);
 * C#m en 25, F#m en 24, Bb en 22, F# en 21 (etapa 3).
 */
export const STAGE_CHORDS = {
  1: ["G", "A", "D", "C", "E", "Em", "Am"],
  2: ["F", "B", "Bm", "Dm"],
  3: ["F#m", "C#m", "Bb", "F#"],
};

/** La etapa de una ronda (desde 1): las 4 primeras de cada 10, las 3 siguientes y las 3 últimas. */
export function stageOf(round = 1, rounds = ROUNDS) {
  const at = (round - 1) / rounds;
  return at < 0.4 ? 1 : at < 0.7 ? 2 : 3;
}

/** Los acordes que pueden salir en una etapa: los suyos y los de las anteriores. */
export const chordsUpTo = (stage) => [1, 2, 3].filter((s) => s <= stage).flatMap((s) => STAGE_CHORDS[s]);

/** «Bm» → { root: "B", quality: "minor" }; «Bb» → { root: "Bb", quality: "major" }. */
export const parseChord = (name) => (name.endsWith("m") ? { root: name.slice(0, -1), quality: "minor" } : { root: name, quality: "major" });

/**
 * El tramo de cada instrumento: lo justo para que la escalera de cada acorde de las tres etapas quepa entera. En el bajo, la
 * 8ª de D (D2 en la 2ª cuerda al aire, o en la 3ª en el traste 5) pide llegar al traste 7.
 */
export const FRETS = { guitar: [0, 5], bass: [0, 7] };
export const KEYS = [48, 71];
const TUNINGS = { guitar: GUITAR_TUNING, bass: BASS_TUNING };

export const qualityLabel = (q) => (q === "major" ? "mayor" : "menor");
export const chordName = (root, q) => `${root}${q === "minor" ? "m" : ""}`;
const T = (n, ivl) => Note.pitchClass(Note.transpose(n, ivl));

/** Notas del arpegio: [1ª, 3ª, 5ª, 8ª]. La 8ª tiene el mismo nombre que la 1ª, una octava arriba. */
export function arpeggio(root, quality) {
  return [root, T(root, quality === "major" ? "3M" : "3m"), T(root, "5P"), root];
}

/** Medios tonos desde la raíz de cada paso del arpegio. */
export const semitonesOf = (quality) => SEMIS[quality];

/** Explicación completa del arpegio. */
export function describe(root, quality) {
  const [r, t, f] = arpeggio(root, quality);
  const third = quality === "major" ? "3ª mayor, 4 medios tonos" : "3ª menor, 3 medios tonos";
  return `${root} ${qualityLabel(quality)}: ${r} (1ª) · ${t} (${third}) · ${f} (5ª justa, 7) · ${r} (8ª, 12).`;
}

/** Todos los lugares del instrumento en su tramo: { string, fret, midi } en el mástil, { midi } en el teclado. */
export function placesOf(instrument) {
  if (instrument === "keyboard") return keysIn(KEYS).map((midi) => ({ midi }));
  return positionsIn(TUNINGS[instrument] ?? GUITAR_TUNING, FRETS[instrument] ?? FRETS.guitar);
}

const topOf = (instrument) => Math.max(...placesOf(instrument).map((p) => p.midi));

/** ¿Cabe la escalera desde esta raíz? La 8ª, doce medios tonos arriba, tiene que estar en el tramo. */
export const roomFrom = (instrument, midi) => midi + 12 <= topOf(instrument);

/** La raíz más grave desde la que cabe la escalera (en el mástil, a igual altura, la del traste más bajo). */
export function rootPlace(instrument, root) {
  const fits = placesOf(instrument).filter((p) => isNote(root, p.midi) && roomFrom(instrument, p.midi));
  fits.sort((a, b) => a.midi - b.midi || (a.fret ?? 0) - (b.fret ?? 0));
  return fits[0] ?? null;
}

/** El lugar de una altura más cercano a la raíz (en el mástil, el traste más próximo; a igual distancia, la cuerda más grave). */
export function nearest(instrument, midi, from) {
  const all = placesOf(instrument).filter((p) => p.midi === midi);
  if (instrument === "keyboard" || !from) return all[0] ?? null;
  all.sort((a, b) => Math.abs(a.fret - from.fret) - Math.abs(b.fret - from.fret) || b.string - a.string);
  return all[0] ?? null;
}

/**
 * Los cuatro lugares de la escalera desde una raíz: lo que ya se tocó (`taps`, en orden) y, para lo que falta, el lugar más
 * cercano a la raíz.
 */
export function ladderPlaces(instrument, root, quality, taps = []) {
  return semitonesOf(quality).map((s, i) => taps[i] ?? nearest(instrument, root.midi + s, root));
}

/**
 * Cómo se toma un toque de «Arma el arpegio». `taps` son los lugares ya acertados, en orden.
 * - "right": el paso que sigue.
 * - "wrong": otra nota (cuenta como error).
 * - "high": la raíz, pero tan aguda que la escalera no cabe arriba (no cuenta: hay que buscar una más grave).
 * - "octave": la nota pedida, en otra octava (no cuenta: la escalera sube dentro de una octava).
 * - "again": una nota que ya está en la escalera (solo suena).
 */
export function judgeTap({ instrument, root, quality }, taps, place) {
  if (taps.some((p) => p.midi === place.midi)) return "again";
  if (!taps.length) {
    if (!isNote(root, place.midi)) return "wrong";
    return roomFrom(instrument, place.midi) ? "right" : "high";
  }
  const i = taps.length;
  const want = taps[0].midi + semitonesOf(quality)[i];
  if (place.midi === want) return "right";
  return (((place.midi - want) % 12) + 12) % 12 === 0 ? "octave" : "wrong";
}

/** ¿Vale este toque para «Toca la 3ª de D»? La nota pedida, más aguda que la raíz marcada. */
export const isStepTap = (t, place) => isNote(t.answer, place.midi) && place.midi > t.start.midi;

/** Un acorde de la etapa: en las etapas 2 y 3, la mitad de las veces uno de los que se acaban de sumar. */
export function chordFor(rng, stage) {
  const pool = stage > 1 && rng() < 0.5 ? STAGE_CHORDS[stage] : chordsUpTo(stage);
  const name = pick(pool, rng);
  const { root, quality } = parseChord(name);
  return { name, root, quality, notes: arpeggio(root, quality) };
}

/** «Arma el arpegio de D mayor»: cuatro toques en orden, desde una raíz que se elige. */
export function buildQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  return { type: "build", instrument, ...c, start: rootPlace(instrument, c.root), explain: describe(c.root, c.quality) };
}

/** «Toca la 3ª de D mayor»: la raíz marcada; la 3ª, la 5ª o la 8ª. */
export function stepQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const idx = pick([1, 1, 2, 2, 3], rng);
  const start = rootPlace(instrument, c.root);
  const answer = c.notes[idx];
  const answers = placesOf(instrument).filter((p) => isNote(answer, p.midi) && p.midi > start.midi);
  const extra = idx === 3 ? " La 8ª (octava) es la misma nota que la 1ª, más aguda." : "";
  return { type: "step", instrument, ...c, start, step: STEPS[idx], answer, answers, explain: describe(c.root, c.quality) + extra };
}

export const NOT_IN_CHORD = "No es del acorde";
export const STEP_CHOICES = ["3ª", "5ª", "8ª", NOT_IN_CHORD];
/** Notas que no son del arpegio para «¿Qué paso es?»: la 2ª, la 4ª y la 6ª. */
const OUTSIDE = [["2M", 2, "2ª"], ["4P", 5, "4ª"], ["6M", 9, "6ª"]];

/** «En D mayor, ¿qué paso es esta nota?»: 3ª, 5ª, 8ª o ninguno (a veces es una 2ª, una 4ª o una 6ª). */
export function whichStepQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const start = rootPlace(instrument, c.root);
  let note;
  let semis;
  let answer;
  let extra = "";
  if (rng() < 0.25) {
    const [ivl, s, name] = pick(OUTSIDE, rng);
    note = T(c.root, ivl);
    semis = s;
    answer = NOT_IN_CHORD;
    extra = ` ${note} es su ${name}: no está en la escalera.`;
  } else {
    const idx = pick([1, 2, 3], rng);
    note = c.notes[idx];
    semis = semitonesOf(c.quality)[idx];
    answer = `${STEPS[idx]}ª`;
  }
  const target = nearest(instrument, start.midi + semis, start);
  return {
    type: "whichStep", instrument, ...c, start, target, note, answer,
    choices: STEP_CHOICES, correct: STEP_CHOICES.indexOf(answer),
    explain: describe(c.root, c.quality) + extra,
  };
}

/** Una pregunta al azar para la ronda `at.round` (las etapas suben con la partida). */
export function makeQuestion(rng = Math.random, instrument = "guitar", at = {}) {
  const stage = stageOf(at.round, at.rounds);
  const r = rng();
  if (r < 0.4) return buildQuestion(rng, instrument, stage);
  if (r < 0.7) return stepQuestion(rng, instrument, stage);
  return whichStepQuestion(rng, instrument, stage);
}
