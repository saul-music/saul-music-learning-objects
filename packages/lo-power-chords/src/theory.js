// Lógica de «Acordes de quinta» (O44): X5 = raíz + 5ª, sin 3ª (ni mayor ni menor), en tu instrumento. Sin DOM ni audio.
// Tres preguntas: «Arma el acorde» (tocando), «¿Es X, Xm o X5?» (la forma) y «¿Tiene 3ª?» (de oído). Las 12 raíces desde el inicio (C87).
import { BASS_TUNING, GUITAR_TUNING, positionsIn } from "@saul-music/instruments";
import { shapeMidis, shapesOf } from "@saul-music/lo-chord-shapes";
import { buildChoices, pick } from "@saul-music/lo-kit";
import { Note } from "tonal";

export const ROOTS = ["E", "A", "D", "G", "C", "B", "F", "F#", "Bb", "C#", "Eb", "Ab"];
export const ROUNDS = 10;
const pc = (n) => Note.pitchClass(n);
const chroma = (n) => Note.chroma(n);
const T = (n, ivl) => pc(Note.transpose(n, ivl));

export const chordName = (root, kind) => `${root}${kind === "minor" ? "m" : kind === "power" ? "5" : ""}`;

/** Notas del acorde (sin la 8ª). */
export function notesOf(root, kind) {
  if (kind === "power") return [root, T(root, "5P")];
  return [root, T(root, kind === "minor" ? "3m" : "3M"), T(root, "5P")];
}

export const joinNotes = (notes) => notes.join(" – ");

export function describe(root, kind) {
  const n = notesOf(root, kind);
  if (kind === "power") return `${root}5 es ${joinNotes(n)}: la raíz y la 5ª (7 semitonos). Sin 3ª no es ni mayor ni menor.`;
  return `${chordName(root, kind)} es ${joinNotes(n)}: tiene 3ª (${kind === "minor" ? "menor" : "mayor"}), por eso no es de quinta.`;
}

// ── Las formas ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const FRETS = { guitar: [0, 9], bass: [0, 7] };
export const KEYS = [48, 71];
const rootMidi = (root) => 48 + chroma(root); // teclado: la raíz entre C3 y B3

/**
 * La forma de guitarra de un X5: la raíz en la 6ª o en la 5ª cuerda, la 5ª en la cuerda siguiente dos trastes más arriba y
 * la raíz de arriba una cuerda más (también dos trastes arriba). Si caben las dos, sale una al azar; si no, la de traste menor.
 */
export function powerShape(root, rng = Math.random) {
  const f6 = (chroma(root) - 4 + 12) % 12;
  const f5 = (chroma(root) - 9 + 12) % 12;
  const use6 = f6 <= 7 && f5 <= 7 ? rng() < 0.5 : f6 <= f5;
  const string = use6 ? 6 : 5;
  const fret = use6 ? f6 : f5;
  const at = (s, f) => ({ string: s, fret: f, midi: GUITAR_TUNING[s] + f });
  return { string, fret, root: at(string, fret), fifth: at(string - 1, fret + 2), octave: at(string - 2, fret + 2) };
}

/** Bajo: la raíz más grave con lugar para su 5ª arriba, en el tramo. */
export function bassStart(root) {
  const all = positionsIn(BASS_TUNING, FRETS.bass);
  const top = Math.max(...all.map((p) => p.midi));
  return all.filter((p) => chroma(root) === p.midi % 12 && p.midi + 7 <= top).sort((a, b) => a.midi - b.midi || a.fret - b.fret)[0];
}

/** Bajo: el lugar de la 5ª, el más cercano a la raíz (la misma cuerda o la de al lado), y el de la 8ª. */
function bassAbove(start, semis) {
  const all = positionsIn(BASS_TUNING, FRETS.bass).filter((p) => p.midi === start.midi + semis && p.string <= start.string);
  return all.sort((a, b) => Math.abs(a.fret - start.fret) - Math.abs(b.fret - start.fret) || b.string - a.string)[0];
}

/**
 * Cómo es un acorde (de quinta, mayor o menor) en un instrumento.
 * `places`: lo que se muestra, de grave a agudo (guitarra y bajo: cuerda y traste; teclado: solo midi);
 * `midis`: lo que suena; en guitarra, `shape` (la forma) si es de quinta.
 */
export function formOf(instrument, root, kind, rng = Math.random) {
  const r = rootMidi(root);
  if (instrument === "keyboard") {
    const midis = kind === "power" ? [r, r + 7, r + 12] : [r, r + (kind === "minor" ? 3 : 4), r + 7];
    return { places: midis.map((midi) => ({ midi })), midis };
  }
  if (instrument === "bass") {
    const start = bassStart(root);
    const semis = kind === "power" ? [0, 7, 12] : [0, kind === "minor" ? 3 : 4, 7, 12];
    // La 8ª solo si cabe en el tramo (con la raíz más aguda, como Eb, no cabe).
    const places = semis.map((s) => (s === 0 ? start : bassAbove(start, s))).filter(Boolean);
    return { places, midis: places.map((p) => p.midi), start };
  }
  if (kind !== "power") {
    // Mayor o menor: la primera forma de chords-db, la misma de «Manos de acorde» (solo se mira y suena).
    const chordShape = shapesOf(root, kind)[0];
    return { chordShape, places: [], midis: shapeMidis(chordShape) };
  }
  const shape = powerShape(root, rng);
  return { shape, places: [shape.root, shape.fifth, shape.octave], midis: [shape.root.midi, shape.fifth.midi, shape.octave.midi] };
}

// ── Las preguntas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** «Arma el acorde»: el nombre y el instrumento vacío; se tocan la raíz y la 5ª (la raíz de arriba suena y no cuenta). */
export function buildQuestion(rng, instrument) {
  const root = pick(ROOTS, rng);
  const form = formOf(instrument, root, "power", rng);
  const notes = notesOf(root, "power");
  const places = form.places;
  const start = instrument === "bass" ? form.start : null;
  // Lo que falta tocar: en guitarra, la raíz y la 5ª en su lugar; en el bajo, la 5ª; en el teclado, las dos notas (cualquier octava).
  const targets = instrument === "guitar" ? [places[0], places[1]] : instrument === "bass" ? [places[1]] : [places[0], places[1]];
  return {
    type: "build", instrument, root, kind: "power", name: chordName(root, "power"), notes, ...form, start, targets,
    explain: describe(root, "power"),
  };
}

/**
 * ¿Cómo cuenta un toque al armar? "right", "again" (el mismo lugar, solo suena), "extra" (una nota del acorde que ya suena, p. ej.
 * la raíz de arriba: suena y no cuenta), "elsewhere" (bajo: nota del acorde en otro lugar) o "wrong".
 * En guitarra se juzga la nota, no el lugar (O60): la raíz y la 5ª valen en cualquier cuerda y traste.
 */
export function judgeBuild(t, done, place) {
  const pc = place.midi % 12;
  const isRoot = pc === chroma(t.root);
  const isFifth = pc === chroma(notesOf(t.root, "power")[1]);
  if (t.instrument === "keyboard") {
    if (done.some((p) => p.midi % 12 === pc)) return "again";
    return isRoot || isFifth ? "right" : "wrong";
  }
  const same = (a, b) => a.string === b.string && a.fret === b.fret;
  if (done.some((p) => same(p, place)) || (t.start && same(t.start, place))) return "again";
  if (t.instrument === "bass") {
    if (place.midi === t.start.midi + 7) return "right";
    if (place.midi === t.start.midi + 12) return "extra";
    return isRoot || isFifth ? "elsewhere" : "wrong";
  }
  if (!isRoot && !isFifth) return "wrong";
  return done.some((p) => p.midi % 12 === pc) ? "extra" : "right";
}

/** Lo que falta tocar después de unos toques: por nota (la raíz y la 5ª), en el lugar que se quiera salvo en el bajo. */
export function missingOf(t, done) {
  if (t.instrument === "bass") return t.targets.filter((p) => !done.some((d) => d.midi === p.midi));
  return t.targets.filter((p) => !done.some((d) => d.midi % 12 === p.midi % 12));
}

const KINDS = ["power", "major", "minor"];

/** «¿Es X, Xm o X5?»: la forma sin nombres; las tres alternativas son las tres calidades de la misma raíz. */
export function identifyQuestion(rng, instrument) {
  const root = pick(ROOTS, rng);
  const kind = pick(["power", "power", "major", "minor"], rng);
  const form = formOf(instrument, root, kind, rng);
  // Siempre las tres calidades de la misma raíz: hay que mirar si hay 3ª.
  const { choices, correct } = buildChoices(chordName(root, kind), KINDS.map((k) => chordName(root, k)), rng, 3);
  return { type: "identify", instrument, root, kind, notes: notesOf(root, kind), ...form, choices, correct, answer: chordName(root, kind), explain: describe(root, kind) };
}

/** «¿Tiene 3ª?»: suena un acorde; sí (mayor o menor) o no (de quinta). */
export function thirdQuestion(rng, instrument) {
  const root = pick(ROOTS, rng);
  const kind = pick(["power", "power", "major", "minor"], rng);
  const form = formOf(instrument, root, kind, rng);
  const answer = kind === "power" ? "No, de quinta" : kind === "major" ? "Sí, mayor" : "Sí, menor";
  const { choices, correct } = buildChoices(answer, ["Sí, mayor", "Sí, menor", "No, de quinta"], rng, 3);
  return { type: "third", instrument, root, kind, notes: notesOf(root, kind), ...form, choices, correct, answer, explain: describe(root, kind) };
}

/** Una pregunta al azar: armar 40 %, nombrar 30 %, oído 30 %. */
export function makeQuestion(rng = Math.random, instrument = "guitar") {
  const r = rng();
  if (r < 0.4) return buildQuestion(rng, instrument);
  if (r < 0.7) return identifyQuestion(rng, instrument);
  return thirdQuestion(rng, instrument);
}
