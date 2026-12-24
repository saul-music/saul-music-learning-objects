// Lógica de «Manos de acorde» (O43): las formas de los acordes que más usan los temas, en tu instrumento. Sin DOM ni audio.
// Tres preguntas: «Arma el acorde» (en el mástil, cuerda por cuerda; en el teclado, sus teclas; en el bajo, su arpegio),
// «¿Qué acorde es?» (la forma, sin nombres) y «¿Qué nota suena aquí?» (una nota marcada de la forma). Los acordes salen por
// etapas (C87): primero cinco abiertos, después tres más y al final F y Bm, con cejilla.
// Las formas de guitarra son las de chords-db (MIT): la primera de cada acorde es la que muestra el sitio en «Posiciones».
import { BASS_TUNING, GUITAR_TUNING, isNote, keysIn, positionsIn, spellingOf } from "@saul-music/instruments";
import { bassPattern, buildChoices, pick, shuffle } from "@saul-music/lo-kit";
import { Chord, Note } from "tonal";
import data from "../data/chords.json";

export const TUNING = data.tuning; // MIDI de las cuerdas al aire, de la 6ª a la 1ª
export const ROOTS = Object.keys(data.chords);
export const QUALITIES = ["major", "minor", "7"]; // lo que trae chords-db (el juego usa mayores y menores)
const SUFFIX = { major: "", minor: "m", 7: "7" };
export const QUALITY_NAME = { major: "mayor", minor: "menor", 7: "de séptima" };
const DEGREE = ["1ª", "3ª", "5ª", "7ª"];

export const symbolOf = (root, quality) => `${root}${SUFFIX[quality]}`;
export const shapesOf = (root, quality) => data.chords[root][quality];
/** Número de cuerda (6 = la más grave) a partir del índice en la forma (0 = 6ª). */
export const stringNumber = (idx) => 6 - idx;

/** MIDI de lo que suena en la forma, de grave a agudo (las cuerdas que no se tocan no suenan). */
export function shapeMidis(shape) {
  return shape.f.map((f, i) => (f < 0 ? null : TUNING[i] + f)).filter((m) => m != null);
}

/** Notas del acorde bien escritas (para Bb: Bb D F, no A# D F). */
export function chordNotes(root, quality) {
  return Chord.get(symbolOf(root, quality)).notes;
}

/** Nombre de la nota que suena en un MIDI, escrita como en el acorde. */
export function spelledIn(midi, root, quality) {
  const chroma = midi % 12;
  return chordNotes(root, quality).find((n) => Note.chroma(n) === chroma) ?? Note.pitchClass(Note.fromMidiSharps(midi));
}

const INTERVALS = { major: [0, 4, 7], minor: [0, 3, 7], 7: [0, 4, 7, 10] };

/** Teclado: las notas del acorde en posición fundamental, con la raíz entre C3 y B3. */
export function keyMidis(root, quality) {
  const base = 48 + Note.chroma(root);
  return INTERVALS[quality].map((i) => base + i);
}

/** Bajo: dónde puede ir la raíz para el arpegio, en la 4ª o la 3ª cuerda entre los trastes 2 y 9. */
export function bassPlaces(root) {
  const pc = Note.chroma(root);
  return [4, 3]
    .map((string) => {
      const f = (((pc - BASS_TUNING[string]) % 12) + 12) % 12;
      return { string, fret: f < 2 ? f + 12 : f };
    })
    .filter(({ fret }) => fret <= 9);
}

/** La figura de un acorde (la usa el sitio): la primera forma de guitarra, las teclas o el primer arpegio del bajo. */
export function chordFigure(root, quality, instrument) {
  if (instrument === "keyboard") return { keys: keyMidis(root, quality) };
  if (instrument === "bass") {
    const place = bassPlaces(root)[0];
    return { place, dots: bassPattern(place.string, place.fret, quality) };
  }
  return { pos: 0, shape: shapesOf(root, quality)[0] };
}

/** MIDI de lo que suena en la figura de un acorde (de grave a agudo). */
export function figureMidis(c) {
  if (c.keys) return c.keys;
  if (c.dots) return c.dots.map((d) => d.midi);
  return shapeMidis(c.shape);
}

// ── Las etapas ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const ROUNDS = 10;
/**
 * Los acordes de cada etapa (C87). Medido en los 100 temas de la publicación `20261216-030649-f8ec`, versión Simplificada: G en
 * 65, D en 53, C en 52, Em en 46, Am en 39; A en 53, E en 42, Dm en 31; F en 41 y Bm en 40, los dos con cejilla.
 */
export const STAGE_CHORDS = { 1: ["G", "C", "D", "Em", "Am"], 2: ["A", "E", "Dm"], 3: ["F", "Bm"] };

/** La etapa de una ronda (desde 1): las 4 primeras de cada 10, las 3 siguientes y las 3 últimas. */
export function stageOf(round = 1, rounds = ROUNDS) {
  const at = (round - 1) / rounds;
  return at < 0.4 ? 1 : at < 0.7 ? 2 : 3;
}

/** Los acordes que pueden salir en una etapa. */
export const chordsOf = (stage) => [1, 2, 3].filter((s) => s <= stage).flatMap((s) => STAGE_CHORDS[s]);

/** «Bm» → { root: "B", quality: "minor" }. */
export const parseChord = (name) => (name.endsWith("m") ? { root: name.slice(0, -1), quality: "minor" } : { root: name, quality: "major" });

/** Un acorde de la etapa: en las etapas 2 y 3, la mitad de las veces uno de los nuevos. */
export function chordFor(rng, stage) {
  const pool = stage > 1 && rng() < 0.5 ? STAGE_CHORDS[stage] : chordsOf(stage);
  const name = pick(pool, rng);
  return { name, ...parseChord(name) };
}

// ── Las formas en cada instrumento ─────────────────────────────────────────────────────────────────────────────────────────

/** La forma de guitarra de un acorde: la primera de chords-db, la misma del sitio. */
export const shapeOf = (name) => shapesOf(parseChord(name).root, parseChord(name).quality)[0];

/** Las cuerdas que suenan en una forma: { string, fret, midi }, de la 6ª a la 1ª. */
export function shapePlaces(shape) {
  return shape.f.map((f, i) => (f < 0 ? null : { string: stringNumber(i), fret: f, midi: TUNING[i] + f })).filter(Boolean);
}

/** Las cuerdas que no se tocan (la × del diagrama). */
export const mutedStrings = (shape) => shape.f.map((f, i) => (f < 0 ? stringNumber(i) : null)).filter(Boolean);

/** La cejilla de una forma: { fret, from, to } de la cuerda más grave a la más aguda que aprieta el índice, o null. */
export function barreOf(shape) {
  const b = shape.b?.[0];
  if (b == null) return null;
  const idx = shape.f.map((f, i) => (f === b ? i : -1)).filter((i) => i >= 0);
  if (idx.length < 2) return null;
  return { fret: b, from: stringNumber(idx[0]), to: stringNumber(idx.at(-1)) };
}

/** Los tramos que se dibujan: en guitarra, del traste 0 al 4 (caben los diez acordes); el bajo, hasta el 7; el teclado, C3 a B4. */
export const FRETS = { guitar: [0, 4], bass: [0, 7] };
export const KEYS = [48, 71];

/** Todos los lugares de un instrumento en su tramo. */
export function placesOf(instrument) {
  if (instrument === "keyboard") return keysIn(KEYS).map((midi) => ({ midi }));
  return positionsIn(instrument === "bass" ? BASS_TUNING : GUITAR_TUNING, FRETS[instrument] ?? FRETS.guitar);
}

/** Bajo: la raíz más grave con lugar para la 8ª arriba (en el tramo). */
export function bassRoot(root) {
  const all = placesOf("bass");
  const top = Math.max(...all.map((p) => p.midi));
  return all.filter((p) => isNote(root, p.midi) && p.midi + 12 <= top).sort((a, b) => a.midi - b.midi || a.fret - b.fret)[0];
}

/** El arpegio del bajo desde la raíz más grave: 1ª, 3ª, 5ª y 8ª, cada una en su lugar más cercano (de grave a agudo). */
export function bassArp(root, quality) {
  const start = bassRoot(root);
  const steps = [0, quality === "minor" ? 3 : 4, 7, 12];
  const all = placesOf("bass");
  const out = [start];
  for (const s of steps.slice(1)) {
    const prev = out.at(-1);
    const options = all.filter((p) => p.midi === start.midi + s && p.string <= prev.string);
    options.sort((a, b) => Math.abs(a.fret - start.fret) - Math.abs(b.fret - start.fret) || b.string - a.string);
    out.push(options[0]);
  }
  return out;
}

/**
 * Cómo es un acorde en un instrumento.
 * - Guitarra: `shape` (la forma), `places` (las cuerdas que suenan), `muted` y `barre`.
 * - Teclado: `keys` (las tres teclas, en posición fundamental).
 * - Bajo: `places` (el arpegio 1ª – 3ª – 5ª – 8ª desde la raíz más grave).
 * `midis` es lo que suena, de grave a agudo.
 */
export function formOf(instrument, name) {
  const { root, quality } = parseChord(name);
  if (instrument === "keyboard") {
    const keys = keyMidis(root, quality);
    return { keys, places: keys.map((midi) => ({ midi })), midis: keys };
  }
  if (instrument === "bass") {
    const places = bassArp(root, quality);
    return { places, midis: places.map((p) => p.midi) };
  }
  const shape = shapeOf(name);
  const places = shapePlaces(shape);
  return { shape, places, muted: mutedStrings(shape), barre: barreOf(shape), midis: places.map((p) => p.midi) };
}

/** El grado de una nota en el acorde: «1ª», «3ª» o «5ª». */
export function degreeOf(midi, root, quality) {
  const i = chordNotes(root, quality).findIndex((n) => Note.chroma(n) === midi % 12);
  return DEGREE[i] ?? "";
}

/** Notas del acorde y explicación corta: «C (C – E – G)». */
const named = (name) => {
  const { root, quality } = parseChord(name);
  return `${name} (${chordNotes(root, quality).join(" – ")})`;
};

// ── Las preguntas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * «Arma el acorde»: el nombre y el instrumento vacío (en el bajo, con la raíz marcada). La ayuda ya no viene sola: la pide la
 * persona con «Pista». `pcs` son las clases de nota (0 a 11) que lleva el acorde: en guitarra vale cualquier cuerda y traste
 * con una de ellas (O60), así que `targets` es solo una forma posible, la que se muestra al pedir ayuda o al fallar.
 */
export function buildQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const form = formOf(instrument, c.name);
  const start = instrument === "bass" ? form.places[0] : null;
  const targets = instrument === "bass" ? form.places.slice(1) : form.places;
  const pcs = [...new Set([...chordNotes(c.root, c.quality).map((n) => Note.chroma(n)), ...form.places.map((p) => p.midi % 12)])];
  return {
    type: "build", instrument, stage, ...c, ...form, start, targets, pcs,
    notes: chordNotes(c.root, c.quality), full: named(c.name),
    explain: instrument === "guitar" ? `${named(c.name)}. Una forma habitual${shapeText(form)}.` : `${named(c.name)}.`,
  };
}

/** Lo que hay que recordar de una forma: las cuerdas que no se tocan y la cejilla. */
function shapeText(form) {
  const muted = form.muted.length ? `. No se toca${form.muted.length > 1 ? "n" : ""} la ${form.muted.map((s) => `${s}ª`).join(" ni la ")}` : "";
  const barre = form.barre ? `. El índice hace cejilla en el traste ${form.barre.fret}` : "";
  return `${muted}${barre}`;
}

/**
 * ¿Cómo cuenta un toque al armar?
 * - "right": una nota del acorde; "again": el mismo lugar otra vez (solo suena);
 * - "wrong": una nota que no es del acorde;
 * - "octave" (bajo): la nota pedida, pero fuera de la octava del arpegio (no cuenta como error).
 * En guitarra se juzga la nota, no el lugar (O60): `G` vale tanto `3 2 0 0 0 3` como `3 2 0 0 3 3`. Una cuerda con otro traste
 * reemplaza al toque anterior de esa cuerda, porque una cuerda suena una sola nota.
 */
export function judgeBuild(t, done, place) {
  if (t.instrument === "keyboard") {
    if (done.some((p) => p.midi % 12 === place.midi % 12)) return "again";
    return t.keys.some((m) => m % 12 === place.midi % 12) ? "right" : "wrong";
  }
  if (t.instrument === "bass") {
    if (place.midi === t.start.midi || done.some((p) => p.midi === place.midi)) return "again";
    if (t.targets.some((p) => p.midi === place.midi)) return "right";
    return t.targets.some((p) => p.midi % 12 === place.midi % 12) || place.midi % 12 === t.start.midi % 12 ? "octave" : "wrong";
  }
  if (done.some((p) => p.string === place.string && p.fret === place.fret)) return "again";
  return t.pcs.includes(place.midi % 12) ? "right" : "wrong";
}

/**
 * Lo que falta por tocar después de unos toques. En el teclado, por nota; en guitarra, un lugar de la forma de ejemplo por cada
 * nota del acorde que aún no suena (da igual en qué cuerda se haya tocado); en el bajo, por lugar.
 */
export function missingOf(t, done) {
  if (t.instrument === "keyboard") return t.places.filter((p) => !done.some((d) => d.midi % 12 === p.midi % 12));
  if (t.instrument === "bass") return t.targets.filter((p) => !done.some((d) => d.midi === p.midi));
  const heard = new Set(done.map((d) => d.midi % 12));
  return t.targets.filter((p) => {
    const pc = p.midi % 12;
    if (heard.has(pc)) return false;
    heard.add(pc); // un solo lugar por nota que falta
    return true;
  });
}

/** Distractores de un acorde: el gemelo (misma raíz, la otra calidad) si es de la ruta, y otros de la etapa. */
function nameChoices(name, stage, rng) {
  const { root, quality } = parseChord(name);
  const twin = `${root}${quality === "minor" ? "" : "m"}`;
  const pool = chordsOf(3).includes(twin) ? [twin] : [];
  const others = shuffle(chordsOf(Math.max(stage, 2)).filter((n) => n !== name && n !== twin), rng);
  return buildChoices(name, [...pool, ...others.slice(0, 3 - pool.length)], rng);
}

/** «¿Qué acorde es?»: la forma sin nombres (en guitarra, el diagrama; en el bajo, con la raíz marcada). */
export function nameQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const form = formOf(instrument, c.name);
  const { choices, correct } = nameChoices(c.name, stage, rng);
  // El juego antepone «Era D.» al equivocarse: aquí van solo sus notas.
  const notes = chordNotes(c.root, c.quality).join(" – ");
  return { type: "name", instrument, stage, ...c, ...form, choices, correct, answer: c.name, explain: `Sus notas: ${notes}.` };
}

/** «¿Qué nota suena aquí?»: la forma en tu instrumento con una nota marcada. */
export function noteQuestion(rng, instrument, stage = 1) {
  const c = chordFor(rng, stage);
  const form = formOf(instrument, c.name);
  const mark = pick(form.places, rng);
  const answer = spelledIn(mark.midi, c.root, c.quality);
  const notes = chordNotes(c.root, c.quality);
  // Las otras notas del acorde (la confusión natural) y las vecinas de la marcada; nunca dos que suenen igual.
  const seen = new Set([Note.chroma(answer)]);
  const others = [...notes, ...[1, 2, 10, 11].map((d) => Note.pitchClass(Note.fromMidiSharps(mark.midi + d)))]
    .filter((n) => !seen.has(Note.chroma(n)) && seen.add(Note.chroma(n)));
  const { choices, correct } = buildChoices(answer, others, rng);
  const degree = degreeOf(mark.midi, c.root, c.quality);
  const where = instrument === "keyboard" ? "La tecla marcada" : `La ${mark.string}ª cuerda ${mark.fret === 0 ? "al aire" : `en el traste ${mark.fret}`}`;
  return {
    type: "note", instrument, stage, ...c, ...form, mark, answer, choices, correct, degree,
    explain: `${where} suena ${answer}: es la ${degree} de ${named(c.name)}.`,
  };
}

/** Una pregunta al azar para la ronda `at.round` (las etapas suben con la partida): armar 40 %, nombrar 30 %, la nota 30 %. */
export function makeQuestion(rng = Math.random, instrument = "guitar", at = {}) {
  const stage = stageOf(at.round, at.rounds);
  const r = rng();
  if (r < 0.4) return buildQuestion(rng, instrument, stage);
  if (r < 0.7) return nameQuestion(rng, instrument, stage);
  return noteQuestion(rng, instrument, stage);
}

/** Nombre de una nota del mástil o del teclado, escrita como en el acorde (para los mensajes). */
export const spellerOf = (t) => spellingOf(t.notes ?? chordNotes(t.root, t.quality));
