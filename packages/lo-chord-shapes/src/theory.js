// Lógica de «Manos de acorde»: formas reales de guitarra (chords-db, MIT) para acordes mayores,
// menores y de séptima. Sin DOM ni audio.
// Con el instrumento (O30): en el teclado, las teclas del acorde en posición fundamental; en el bajo, su arpegio movible
// (raíz en la 4ª o la 3ª cuerda). Mismas preguntas en los tres.
import { BASS_TUNING, bassPattern, buildChoices, pick } from "@saul-music/lo-kit";
import { Chord, Note } from "tonal";
import data from "../data/chords.json";

export const TUNING = data.tuning; // MIDI de las cuerdas al aire, de la 6ª a la 1ª
export const ROOTS = Object.keys(data.chords);
export const QUALITIES = ["major", "minor", "7"];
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

/** Notas del acorde bien escritas (para Eb: Eb G Bb, no D# G A#). */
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

/** Lo que se dibuja de un acorde en cada instrumento: forma de guitarra, teclas o arpegio del bajo. */
function figureOf(root, quality, instrument, rng, pos = 0) {
  if (instrument === "keyboard") return { keys: keyMidis(root, quality) };
  if (instrument === "bass") {
    const places = bassPlaces(root);
    const place = rng ? pick(places, rng) : places[0];
    return { place, dots: bassPattern(place.string, place.fret, quality) };
  }
  const shapes = shapesOf(root, quality);
  const p = Math.min(pos, shapes.length - 1);
  return { pos: p, shape: shapes[p] };
}

/** La figura de un acorde para el ejemplo de la intro: la primera forma de guitarra, las teclas o el primer arpegio. */
export const chordFigure = (root, quality, instrument) => figureOf(root, quality, instrument, null, 0);

function randomShape(rng, instrument = "guitar") {
  const root = pick(ROOTS, rng);
  const quality = pick(QUALITIES, rng);
  const pos = rng() < 0.65 ? 0 : shapesOf(root, quality).length - 1; // la primera posición es la más común
  return { root, quality, instrument, symbol: symbolOf(root, quality), ...figureOf(root, quality, instrument, rng, pos) };
}

/** MIDI de lo que suena en la figura de un acorde (de grave a agudo). */
export function figureMidis(c) {
  if (c.keys) return c.keys;
  if (c.dots) return c.dots.map((d) => d.midi);
  return shapeMidis(c.shape);
}

/** Acordes parecidos para confundir: misma raíz con otra calidad, y raíces vecinas con la misma calidad. */
function similarSymbols(root, quality) {
  const i = ROOTS.indexOf(root);
  return [
    ...QUALITIES.filter((q) => q !== quality).map((q) => symbolOf(root, q)),
    ...[-5, -2, 2, 5, 7].map((d) => symbolOf(ROOTS[(i + d + 12) % 12], quality)),
  ];
}

const parse = (symbol) => {
  const quality = symbol.endsWith("7") ? "7" : symbol.endsWith("m") ? "minor" : "major";
  const root = quality === "major" ? symbol : symbol.slice(0, -1);
  return { root, quality };
};

/** Ves una forma: «¿Qué acorde es?». */
export function nameShapeQuestion(rng, instrument) {
  const c = randomShape(rng, instrument);
  const { choices, correct } = buildChoices(c.symbol, similarSymbols(c.root, c.quality), rng);
  const notes = chordNotes(c.root, c.quality);
  return { type: "nameShape", ...c, answer: c.symbol, choices, correct, explain: `Es ${c.symbol} (${c.root} ${QUALITY_NAME[c.quality]}): ${notes.join(" – ")}.` };
}

/** Ves un nombre: «¿Cuál es su forma?». Las alternativas son formas de otros acordes. */
export function pickShapeQuestion(rng, instrument) {
  const c = randomShape(rng, instrument);
  const { choices: symbols, correct } = buildChoices(c.symbol, similarSymbols(c.root, c.quality), rng);
  const choices = symbols.map((s) => {
    if (s === c.symbol) return { symbol: s, ...(c.keys ? { keys: c.keys } : c.dots ? { dots: c.dots, place: c.place } : { shape: c.shape }) };
    const p = parse(s);
    return { symbol: s, ...figureOf(p.root, p.quality, c.instrument, null, c.pos) };
  });
  const notes = chordNotes(c.root, c.quality);
  return { type: "pickShape", ...c, answer: c.symbol, choices, correct, explain: `${c.symbol} lleva ${notes.join(" – ")}. Las demás formas eran ${symbols.filter((s) => s !== c.symbol).join(", ")}.` };
}

/** Teclado: «En este acorde de E, ¿qué nota es la tecla marcada?». Bajo: «¿qué nota suena en el punto marcado?». */
function markedNoteQuestion(rng, c) {
  const i = Math.floor(rng() * (c.keys ?? c.dots).length);
  const midi = c.keys ? c.keys[i] : c.dots[i].midi;
  const answer = spelledIn(midi, c.root, c.quality);
  const notes = chordNotes(c.root, c.quality);
  const others = [...notes, ...[1, 2, 10, 11].map((d) => Note.pitchClass(Note.fromMidiSharps(midi + d)))]
    .filter((n) => Note.chroma(n) !== Note.chroma(answer));
  const { choices, correct } = buildChoices(answer, others, rng);
  const degree = DEGREE[notes.findIndex((n) => Note.chroma(n) === Note.chroma(answer))] ?? "";
  if (c.keys) {
    return { type: "stringNote", ...c, markMidi: midi, answer, choices, correct, explain: `La tecla marcada es ${answer}: la ${degree} de ${c.symbol} (${notes.join(" – ")}).` };
  }
  const dot = c.dots[i];
  const open = Note.pitchClass(Note.fromMidiSharps(BASS_TUNING[dot.string]));
  return {
    type: "stringNote", ...c, mark: { string: dot.string, fret: dot.fret }, string: dot.string, fret: dot.fret, answer, choices, correct,
    explain: `La ${dot.string}ª cuerda (${open} al aire) en el traste ${dot.fret} suena ${answer}: es la ${degree} de ${c.symbol} (${notes.join(" – ")}).`,
  };
}

/** «En esta forma de E, ¿qué nota suena en la 3ª cuerda?» → G#, la 3ª del acorde. */
export function stringNoteQuestion(rng, instrument) {
  const c = randomShape(rng, instrument);
  if (c.keys || c.dots) return markedNoteQuestion(rng, c);
  const played = c.shape.f.map((f, i) => (f >= 0 ? i : -1)).filter((i) => i >= 0);
  const idx = pick(played, rng);
  const fret = c.shape.f[idx];
  const midi = TUNING[idx] + fret;
  const answer = spelledIn(midi, c.root, c.quality);
  const notes = chordNotes(c.root, c.quality);
  const others = [...notes, ...[1, 2, 10, 11].map((d) => Note.pitchClass(Note.fromMidiSharps(midi + d)))]
    .filter((n) => Note.chroma(n) !== Note.chroma(answer));
  const { choices, correct } = buildChoices(answer, others, rng);
  const degree = DEGREE[notes.findIndex((n) => Note.chroma(n) === Note.chroma(answer))] ?? "";
  const open = Note.pitchClass(Note.fromMidiSharps(TUNING[idx]));
  const where = fret === 0 ? "al aire" : `en el traste ${fret}`;
  return {
    type: "stringNote", ...c, string: stringNumber(idx), stringIdx: idx, fret, answer, choices, correct,
    explain: `La ${stringNumber(idx)}ª cuerda (${open} al aire) ${where} suena ${answer}: es la ${degree} de ${c.symbol} (${notes.join(" – ")}).`,
  };
}

/** Una pregunta al azar, para el instrumento elegido (guitarra si no se indica). */
export function makeQuestion(rng = Math.random, instrument = "guitar") {
  const r = rng();
  if (r < 0.4) return nameShapeQuestion(rng, instrument);
  if (r < 0.75) return pickShapeQuestion(rng, instrument);
  return stringNoteQuestion(rng, instrument);
}
