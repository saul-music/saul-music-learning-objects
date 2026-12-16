// Lógica de «Luz y sombra» (O42): reconocer de oído si un acorde es mayor o menor, en tu instrumento. Sin DOM ni audio.
// Tres preguntas: «¿Mayor o menor?» (suena un acorde), «En una progresión» (suenan cuatro acordes y uno está marcado) y «Toca la
// 3ª que oíste» (suena un acorde con su raíz marcada en el instrumento). Los acordes salen por etapas (C87): primero los
// abiertos que más usan los temas, después esos mismos en otra posición y al final los que piden cejilla.
import { BASS_TUNING, GUITAR_TUNING, isNote, keysIn, positionsIn } from "@saul-music/instruments";
import { pick } from "@saul-music/lo-kit";
import { shapesOf } from "@saul-music/lo-chord-shapes";
import { Note } from "tonal";

export const ROUNDS = 10;
export const CHOICES = ["Mayor", "Menor"];
const THIRD = { major: 4, minor: 3 };

/**
 * Los acordes de cada etapa (C87), los mismos que «Escalera del acorde» (lección 5). Medido en los 100 temas de la publicación
 * `20261216-030649-f8ec`, versión Simplificada: G en 65 temas, A y D en 53, C en 52, Em en 46, E en 42, Am en 39; después F en 41,
 * Bm en 40, Dm en 31, B en 29, C#m en 25, F#m en 24, Bb en 22 y F# en 21. En la etapa 2 suenan los abiertos en otra posición.
 */
export const OPEN_CHORDS = ["G", "A", "D", "C", "E", "Em", "Am"];
export const LATER_CHORDS = ["F", "B", "Bm", "Dm", "F#m", "C#m", "Bb", "F#"];

/** La etapa de una ronda (desde 1): las 4 primeras de cada 10, las 3 siguientes y las 3 últimas. */
export function stageOf(round = 1, rounds = ROUNDS) {
  const at = (round - 1) / rounds;
  return at < 0.4 ? 1 : at < 0.7 ? 2 : 3;
}

/** Los acordes que pueden sonar en una etapa. */
export const chordsOf = (stage) => (stage < 3 ? OPEN_CHORDS : [...OPEN_CHORDS, ...LATER_CHORDS]);

/** «Bm» → { root: "B", quality: "minor" }; «Bb» → { root: "Bb", quality: "major" }. */
export const parseChord = (name) => (name.endsWith("m") ? { root: name.slice(0, -1), quality: "minor" } : { root: name, quality: "major" });
export const chordName = (root, q) => `${root}${q === "minor" ? "m" : ""}`;
export const qualityLabel = (q) => (q === "major" ? "mayor" : "menor");
const T = (n, ivl) => Note.pitchClass(Note.transpose(n, ivl));
const chromaOf = (name) => Note.chroma(name);

/** Notas del acorde (1ª, 3ª y 5ª), bien escritas: Bb – D – F, no A# – D – F. */
export function triad(root, quality) {
  return [root, T(root, quality === "major" ? "3M" : "3m"), T(root, "5P")];
}

/** Explicación: por qué suena mayor o menor. */
export function describe(root, quality) {
  const [r, t, f] = triad(root, quality);
  return `${chordName(root, quality)} (${r} – ${t} – ${f}): su 3ª, ${t}, está a ${THIRD[quality]} medios tonos de ${r}. Por eso suena ${qualityLabel(quality)}.`;
}

// ── Cómo suena cada acorde en cada instrumento ──────────────────────────────────────────────────────────────────────────────

const STRINGS = [6, 5, 4, 3, 2, 1]; // el orden de las formas: de la 6ª a la 1ª
const midiOf = (string, fret) => GUITAR_TUNING[string] + fret;

/** La forma de siempre (la primera de «Manos de acorde», chords-db): abierta si existe, con cejilla si no. */
export const firstShape = (root, quality) => shapesOf(root, quality)[0].f;

/**
 * La misma forma en otra posición: con cejilla, la raíz en la 6ª cuerda (forma de E) o en la 5ª (forma de A), la de traste más
 * bajo que no sea la abierta. G: 3 5 5 4 3 3; Gm: 3 5 5 3 3 3; D: x 5 7 7 7 5.
 */
export function barreShape(root, quality) {
  const pc = chromaOf(root);
  const onE = (pc - 4 + 12) % 12;
  const onA = (pc - 9 + 12) % 12;
  const minor = quality === "minor";
  const eShape = (r) => [r, r + 2, r + 2, minor ? r : r + 1, r, r];
  const aShape = (r) => [-1, r, r + 2, r + 2, minor ? r + 1 : r + 2, r];
  const options = [onE > 0 && { fret: onE, f: eShape(onE) }, onA > 0 && { fret: onA, f: aShape(onA) }].filter(Boolean);
  options.sort((a, b) => a.fret - b.fret);
  return options[0].f;
}

/** Los lugares de una forma de guitarra: { string, fret, midi } de grave a agudo (las cuerdas que no se tocan no están). */
export function shapePlaces(frets) {
  return frets.map((f, i) => (f < 0 ? null : { string: STRINGS[i], fret: f, midi: midiOf(STRINGS[i], f) })).filter(Boolean);
}

/** El tramo de trastes que muestra una forma: desde la cejuela si está cerca; si no, desde un traste antes. */
export function windowOf(places) {
  const fretted = places.map((p) => p.fret).filter((f) => f > 0);
  const max = Math.max(...places.map((p) => p.fret));
  const low = places.some((p) => p.fret === 0) || Math.min(...fretted) <= 3 ? 0 : Math.min(...fretted) - 1;
  const high = Math.min(12, Math.max(low + 4, max + 1));
  return [Math.max(0, Math.min(low, high - 4)), high];
}

/** Teclado: el tramo que se dibuja y la raíz más grave (de C3 a B3). */
export const KEYS = [48, 71];
const keyRoot = (root) => 48 + chromaOf(root);

/**
 * Las teclas de un acorde: en posición fundamental (1ª, 3ª, 5ª) o, en la etapa 2, invertido: la 3ª abajo (1ª inversión) o la
 * raíz arriba (2ª inversión). Si se pasa del tramo, baja una octava.
 */
export function keyVoicing(root, quality, inversion = 0) {
  const r = keyRoot(root);
  const t = THIRD[quality];
  const forms = [[r, r + t, r + 7], [r + t, r + 7, r + 12], [r + 7, r + 12, r + 12 + t]];
  const v = forms[inversion];
  return Math.max(...v) > KEYS[1] ? v.map((m) => m - 12) : v;
}

/** Bajo: el tramo del mástil para tocar y la raíz más grave (de E1 a Eb2). */
export const FRETS = { guitar: [0, 5], bass: [0, 7] };
const bassLow = (root) => 28 + ((chromaOf(root) - 4 + 12) % 12);

/**
 * El arpegio del bajo: 1ª, 3ª, 5ª y 8ª desde la raíz más grave o, en la etapa 2, con la 3ª arriba: 5ª, 8ª y la 3ª una octava
 * más aguda (la décima), como la toca un bajista para que el color quede arriba.
 */
export function bassVoicing(root, quality, high = false) {
  const r = bassLow(root);
  const t = THIRD[quality];
  return high ? [r + 7, r + 12, r + 12 + t] : [r, r + t, r + 7, r + 12];
}

/**
 * Dónde se tocan unas notas en el bajo, de grave a agudo: cada una en la misma cuerda (más arriba) o en una más aguda, en la
 * posición más compacta (y, a igual tramo, la más baja). Hasta el traste 12.
 */
export function bassPlaces(midis) {
  const all = positionsIn(BASS_TUNING, [0, 12]);
  let best = null;
  const walk = (i, chosen) => {
    if (i === midis.length) {
      const frets = chosen.map((p) => p.fret);
      const score = [Math.max(...frets) - Math.min(...frets), Math.max(...frets)];
      if (!best || score[0] < best.score[0] || (score[0] === best.score[0] && score[1] < best.score[1])) best = { score, places: chosen };
      return;
    }
    for (const p of all) {
      if (p.midi !== midis[i]) continue;
      const prev = chosen.at(-1);
      if (prev && (p.string > prev.string || (p.string === prev.string && p.fret <= prev.fret))) continue;
      walk(i + 1, [...chosen, p]);
    }
  };
  walk(0, []);
  return best?.places ?? [];
}

/**
 * Cómo suena y cómo se dibuja un acorde en un instrumento. `alt` es la otra posición de la etapa 2.
 * - `chord`: las notas que suenan juntas (en el bajo suena la guitarra con la raíz en el bajo, como en el sitio).
 * - `arp`: el arpegio que sigue, para oír la 3ª (en guitarra y teclado, 1ª – 3ª – 5ª desde la raíz más grave de la forma).
 * - `places`: dónde está cada nota que se muestra al responder, con `degree` (0 = 1ª, 1 = 3ª, 2 = 5ª).
 * - `frets` o `keys`: el tramo que se dibuja.
 */
export function voicing(instrument, root, quality, { alt = false, inversion = 1 } = {}) {
  const [r, t, f] = triad(root, quality);
  const degreeOf = (midi) => [r, t, f].findIndex((n) => isNote(n, midi));
  const shape = alt ? barreShape(root, quality) : firstShape(root, quality);
  const guitar = shapePlaces(shape);
  if (instrument === "keyboard") {
    const keys = keyVoicing(root, quality, alt ? inversion : 0);
    const r0 = keyRoot(root);
    return { chord: keys, arp: [r0, r0 + THIRD[quality], r0 + 7], places: keys.map((midi) => ({ midi, degree: degreeOf(midi) })), keys: KEYS, shape };
  }
  if (instrument === "bass") {
    const notes = bassVoicing(root, quality, alt);
    const places = bassPlaces(notes);
    return { chord: guitar.map((p) => p.midi), arp: notes, places: places.map((p) => ({ ...p, degree: degreeOf(p.midi) })), frets: windowOf(places), shape };
  }
  return { chord: guitar.map((p) => p.midi), arp: arpFromRoot(guitar.map((p) => p.midi), root, quality), places: guitar.map((p) => ({ ...p, degree: degreeOf(p.midi) })), frets: windowOf(guitar), shape };
}

/** El arpegio 1ª – 3ª – 5ª desde la raíz más grave de unas notas. */
function arpFromRoot(midis, root, quality) {
  const base = Math.min(...midis.filter((m) => isNote(root, m)));
  return [base, base + THIRD[quality], base + 7];
}

// ── Las preguntas ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Un acorde de la etapa y si suena en otra posición. En la etapa 3, la mitad de las veces uno de los nuevos. */
export function chordFor(rng, stage) {
  const pool = stage === 3 && rng() < 0.5 ? LATER_CHORDS : chordsOf(stage);
  const name = pick(pool, rng);
  const { root, quality } = parseChord(name);
  const open = OPEN_CHORDS.includes(name);
  const alt = open && (stage === 2 || (stage === 3 && rng() < 0.5));
  return { name, root, quality, alt, inversion: rng() < 0.5 ? 1 : 2, notes: triad(root, quality) };
}

/** «¿Mayor o menor?»: suena un acorde en tu instrumento. */
export function earQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const v = voicing(instrument, c.root, c.quality, c);
  const other = c.quality === "major" ? "minor" : "major";
  return {
    type: "ear", instrument, stage, ...c, ...v,
    contrast: voicing(instrument, c.root, other, c),
    choices: CHOICES, correct: c.quality === "major" ? 0 : 1, answer: CHOICES[c.quality === "major" ? 0 : 1],
    explain: `Sonaba ${describe(c.root, c.quality)}`,
  };
}

/** Grados de las progresiones (siempre en tono mayor): I, ii, iii, IV, V y vi. */
const DEGREES = { I: ["1P", "major"], ii: ["2M", "minor"], iii: ["3M", "minor"], IV: ["4P", "major"], V: ["5P", "major"], vi: ["6M", "minor"] };
/** Progresiones comunes: sintéticas (el repo es público: ningún tema, M9). */
export const PROGRESSIONS = [
  ["I", "V", "vi", "IV"], ["I", "vi", "IV", "V"], ["vi", "IV", "I", "V"], ["I", "IV", "V", "I"],
  ["I", "ii", "V", "I"], ["I", "IV", "vi", "V"], ["I", "iii", "IV", "V"],
];
export const KEYS_OF = ["C", "D", "E", "F", "G", "A", "Bb"];

/** Los acordes de una progresión en un tono: ["G", "D", "Em", "C"]. */
export function progressionIn(key, degrees) {
  return degrees.map((d) => {
    const [ivl, q] = DEGREES[d];
    return chordName(T(key, ivl), q);
  });
}

/** Las progresiones que se pueden armar con los acordes de una etapa. */
export function progressionsFor(stage) {
  const allowed = new Set(chordsOf(stage));
  return KEYS_OF.flatMap((key) => PROGRESSIONS.map((degrees) => ({ key, degrees, chords: progressionIn(key, degrees) })))
    .filter((p) => p.chords.every((c) => allowed.has(c)));
}

/**
 * «En una progresión»: suenan cuatro acordes; ¿el marcado es mayor o menor? La mitad de las veces se pregunta por un menor. Solo
 * se marca un acorde que no se repite (si no, la otra casilla diría la respuesta). En la etapa 2 suenan en la otra posición.
 */
export function progressionQuestion(rng, instrument, stage = 1) {
  const p = pick(progressionsFor(stage), rng);
  const want = rng() < 0.5 ? "major" : "minor";
  const once = p.chords.map((c, i) => i).filter((i) => p.chords.filter((c) => parseChord(c).root === parseChord(p.chords[i]).root).length === 1);
  const idxs = once.filter((i) => parseChord(p.chords[i]).quality === want);
  const at = pick(idxs.length ? idxs : once, rng);
  const { root, quality } = parseChord(p.chords[at]);
  const alt = stage === 2;
  return {
    type: "progression", instrument, stage, ...p, at, root, quality, name: p.chords[at], notes: triad(root, quality), alt,
    sounds: p.chords.map((c) => voicing(instrument, parseChord(c).root, parseChord(c).quality, { alt }).chord),
    choices: [`${root} mayor`, `${root} menor`], correct: quality === "major" ? 0 : 1,
    explain: `La progresión: ${p.chords.join(" – ")}. El acorde ${at + 1} era ${describe(root, quality)}`,
  };
}

/** Todos los lugares del instrumento en su tramo: { string, fret, midi } en el mástil, { midi } en el teclado. */
export function placesOf(instrument) {
  if (instrument === "keyboard") return keysIn(KEYS).map((midi) => ({ midi }));
  return positionsIn(instrument === "bass" ? BASS_TUNING : GUITAR_TUNING, FRETS[instrument] ?? FRETS.guitar);
}

/**
 * Dónde se marca la raíz para tocar su 3ª: un lugar con la 3ª mayor más arriba en el tramo. En las etapas 1 y 3, el más grave
 * (en el mástil, a igual altura, el traste más bajo); en la 2, otro.
 */
export function rootPlaceFor(instrument, root, stage, rng = Math.random) {
  const all = placesOf(instrument);
  const top = Math.max(...all.map((p) => p.midi));
  const fits = all.filter((p) => isNote(root, p.midi) && p.midi + 4 <= top);
  fits.sort((a, b) => a.midi - b.midi || (a.fret ?? 0) - (b.fret ?? 0));
  if (stage !== 2 || fits.length < 2) return fits[0];
  return pick(fits.slice(1), rng);
}

/** «Toca la 3ª que oíste»: la raíz marcada; vale la 3ª del acorde que sonó en cualquier lugar más agudo que ella. */
export function thirdQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const start = rootPlaceFor(instrument, c.root, stage, rng);
  const third = c.notes[1];
  const otherThird = T(c.root, c.quality === "major" ? "3m" : "3M");
  const answers = placesOf(instrument).filter((p) => isNote(third, p.midi) && p.midi > start.midi);
  const v = voicing(instrument, c.root, c.quality, c);
  return {
    type: "third", instrument, stage, ...c, start, answer: third, otherThird, answers,
    chord: v.chord, arp: [start.midi, start.midi + THIRD[c.quality], start.midi + 7],
    explain: `Sonó ${describe(c.root, c.quality)}`,
  };
}

/** ¿Vale este toque? La 3ª que sonó, más aguda que la raíz marcada. */
export const isThirdTap = (t, place) => isNote(t.answer, place.midi) && place.midi > t.start.midi;

/** Una pregunta al azar para la ronda `at.round` (las etapas suben con la partida). */
export function makeQuestion(rng = Math.random, instrument = "guitar", at = {}) {
  const stage = stageOf(at.round, at.rounds);
  const r = rng();
  if (r < 0.4) return earQuestion(rng, instrument, stage);
  if (r < 0.7) return progressionQuestion(rng, instrument, stage);
  return thirdQuestion(rng, instrument, stage);
}
