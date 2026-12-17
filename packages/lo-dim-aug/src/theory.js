// Lógica de «Disminuidos y aumentados» (O45): tríadas con la 5ª alterada, en tu instrumento. Sin DOM ni audio.
//   mayor: 1 – 3M – 5J   menor: 1 – 3m – 5J   disminuido (dim): 1 – 3m – 5dim   aumentado (aug): 1 – 3M – 5aum
// Tres preguntas: «Mueve la 5ª» (tocando), «¿Qué acorde es?» (la forma) y «¿Cuál suena?» (de oído), por etapas (C87):
// 1) disminuido contra el menor, 2) aumentado contra el mayor, 3) los cuatro mezclados; las doce raíces en todas.
import { BASS_TUNING, GUITAR_TUNING, positionsIn } from "@saul-music/instruments";
import { buildChoices, pick } from "@saul-music/lo-kit";
import { Note } from "tonal";

const CANDIDATES = ["C", "D", "E", "F", "G", "A", "B", "Bb", "Eb", "Ab", "Db", "C#", "F#", "G#", "D#", "A#"];
const INTERVALS = { major: ["3M", "5P"], minor: ["3m", "5P"], dim: ["3m", "5d"], aug: ["3M", "5A"] };
export const SUFFIX = { major: "", minor: "m", dim: "dim", aug: "aug" };
export const WORD = { major: "Mayor", minor: "Menor", dim: "Disminuido", aug: "Aumentado" };
export const KINDS = ["major", "minor", "dim", "aug"];
/** De qué acorde parte cada uno: el dim del menor y el aug del mayor. */
export const BASE_OF = { major: "major", minor: "minor", dim: "minor", aug: "major" };
const SHIFT = { major: 0, minor: 0, dim: -1, aug: 1 };
export const ROUNDS = 10;

const pc = (n) => Note.pitchClass(n);
const chroma = (n) => Note.chroma(n);
const T = (n, ivl) => pc(Note.transpose(n, ivl));

export function notesOf(root, kind) {
  const [third, fifth] = INTERVALS[kind];
  return [root, T(root, third), T(root, fifth)];
}
export const chordName = (root, kind) => `${root}${SUFFIX[kind]}`;
export const joinNotes = (notes) => notes.join(" – ");

/** Raíces cuyos acordes disminuido y aumentado se escriben sin dobles alteraciones. */
export const ROOTS = CANDIDATES.filter((r) => ["dim", "aug"].every((k) => !/##|bb/.test(notesOf(r, k).join(""))));

/** MIDI para oírlo: raíz, 3ª, 5ª y la raíz arriba. */
export function voicing(root, kind) {
  const r = Note.midi(`${root}3`);
  const up = (n) => { let m = Note.midi(`${n}3`); while (m < r) m += 12; while (m - r >= 12) m -= 12; return m; };
  const [, t, f] = notesOf(root, kind);
  return [r, up(t), up(f), r + 12];
}

export function describe(root, kind) {
  const n = notesOf(root, kind);
  const why = {
    major: "3ª mayor y 5ª justa",
    minor: "3ª menor y 5ª justa",
    dim: "3ª menor y 5ª disminuida (6 semitonos): la 5ª baja medio tono",
    aug: "3ª mayor y 5ª aumentada (8 semitonos): la 5ª sube medio tono",
  }[kind];
  return `${chordName(root, kind)} es ${joinNotes(n)}: ${why}.`;
}

// ── Etapas ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const STAGE_KINDS = { 1: ["dim", "minor"], 2: ["aug", "major"], 3: KINDS };

export function stageOf(round = 1, rounds = ROUNDS) {
  const at = (round - 1) / rounds;
  return at < 0.4 ? 1 : at < 0.7 ? 2 : 3;
}

// ── Las formas en cada instrumento ─────────────────────────────────────────────────────────────────────────────────────────

export const FRETS = { guitar: [0, 9], bass: [0, 7] };
export const KEYS = [48, 71];
const rootMidi = (root) => 48 + chroma(root); // teclado: la raíz entre C3 y B3

const STRING_SETS = [[4, 3, 2], [3, 2, 1], [5, 4, 3], [6, 5, 4]];
const HIGH_SETS = [[3, 2, 1]]; // las tres cuerdas más agudas
const PERMUTATIONS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const guitarCache = new Map();

/**
 * La tríada de guitarra del acorde base (mayor o menor), en tres cuerdas seguidas, abierta a cuatro trastes como mucho y lo más cerca de la cejuela que se pueda. La 5ª queda a un traste
 * de más y de menos dentro del tramo: así el mismo dibujo vale para pasar al dim o al aug moviendo un dedo.
 */
function guitarBase(root, quality, high = false) {
  const key = `${root}${quality}${high ? "-high" : ""}`;
  if (guitarCache.has(key)) return guitarCache.get(key);
  const [r, t, f] = notesOf(root, quality).map(chroma);
  const wanted = [r, t, f];
  let best = null;
  (high ? HIGH_SETS : STRING_SETS).forEach((set, si) => PERMUTATIONS.forEach((perm, pi) => {
    // perm[i] = qué nota (0 raíz, 1 3ª, 2 5ª) toca la cuerda i del juego
    const frets = set.map((s, i) => (wanted[perm[i]] - (GUITAR_TUNING[s] % 12) + 12) % 12);
    if (frets.some((x) => x > FRETS.guitar[1])) return;
    const fifthFret = frets[perm.indexOf(2)];
    if (fifthFret < 1 || fifthFret > FRETS.guitar[1] - 1) return;
    const span = Math.max(...frets) - Math.min(...frets);
    if (span > 4) return;
    const score = [Math.max(...frets), span, si, pi];
    if (!best || lessThan(score, best.score)) {
      best = { score, places: perm.map((n, i) => ({ string: set[i], fret: frets[i], midi: GUITAR_TUNING[set[i]] + frets[i], note: n })) };
    }
  }));
  const out = best && [0, 1, 2].map((n) => best.places.find((p) => p.note === n));
  guitarCache.set(key, out);
  return out;
}

/** Orden lexicográfico de las puntuaciones (traste más alto, apertura, juego de cuerdas, permutación). */
const lessThan = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
const withoutNote = ({ note, ...p }) => p;

/** El bajo: la raíz más grave que deje lugar a la 5ª aumentada; la 3ª y la 5ª, en el lugar más cercano de la cuerda de al lado o la misma. */
export function bassStart(root) {
  const all = positionsIn(BASS_TUNING, FRETS.bass);
  const top = Math.max(...all.map((p) => p.midi));
  return all.filter((p) => chroma(root) === p.midi % 12 && p.midi + 8 <= top).sort((a, b) => a.midi - b.midi || a.fret - b.fret)[0];
}
function bassAbove(start, semis) {
  const all = positionsIn(BASS_TUNING, FRETS.bass).filter((p) => p.midi === start.midi + semis && p.string <= start.string);
  return all.sort((a, b) => Math.abs(a.fret - start.fret) - Math.abs(b.fret - start.fret) || b.string - a.string)[0];
}

/**
 * Cómo es un acorde en un instrumento: `base` (raíz, 3ª y 5ª del mayor o el menor del que parte), `places` (el acorde mismo) y
 * `fifthFrom`/`fifthTo`, la 5ª antes y después de moverla (el mismo lugar si no hay cambio). `midis` suena de grave a agudo.
 */
export function formOf(instrument, root, kind, high = false) {
  const quality = BASE_OF[kind];
  const shift = SHIFT[kind];
  let base;
  if (instrument === "keyboard") {
    const r = rootMidi(root);
    base = [r, r + (quality === "minor" ? 3 : 4), r + 7].map((midi) => ({ midi }));
    const places = base.map((p, i) => (i === 2 ? { midi: p.midi + shift } : p));
    return pack(base, places);
  }
  if (instrument === "bass") {
    const start = bassStart(root);
    base = [start, bassAbove(start, quality === "minor" ? 3 : 4), bassAbove(start, 7)];
    const fifth = bassAbove(start, 7 + shift);
    return pack(base, [base[0], base[1], fifth]);
  }
  base = (guitarBase(root, quality, high) ?? guitarBase(root, quality)).map(withoutNote);
  const f = base[2];
  const moved = { string: f.string, fret: f.fret + shift, midi: f.midi + shift };
  return pack(base, [base[0], base[1], moved]);
}

function pack(base, places) {
  return { base, places, fifthFrom: base[2], fifthTo: places[2], midis: places.map((p) => p.midi).sort((a, b) => a - b), baseMidis: base.map((p) => p.midi).sort((a, b) => a - b) };
}

// ── Las preguntas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const kindsFor = (stage) => STAGE_KINDS[stage] ?? KINDS;

/** «Mueve la 5ª»: el acorde base armado y se toca dónde queda su 5ª al bajarla (dim) o subirla (aug) medio tono. */
export function moveQuestion(rng, instrument, stage = 3) {
  const kind = pick(kindsFor(stage).filter((k) => k === "dim" || k === "aug"), rng);
  const root = pick(ROOTS, rng);
  const from = BASE_OF[kind];
  const notes = notesOf(root, kind);
  const baseNotes = notesOf(root, from);
  return {
    type: "move", instrument, root, kind, from, name: chordName(root, kind), fromName: chordName(root, from),
    notes, baseNotes, oldFifth: baseNotes[2], newFifth: notes[2], ...formOf(instrument, root, kind, rng() < 0.5),
    explain: `${chordName(root, kind)} es ${chordName(root, from)} con la 5ª medio tono más ${kind === "dim" ? "abajo" : "arriba"}: ${baseNotes[2]} pasa a ${notes[2]}. Sus notas: ${joinNotes(notes)}.`,
  };
}

/** ¿Cómo cuenta un toque al mover la 5ª? "right", "same" (la 5ª justa, sin mover), "chord" (la raíz o la 3ª) o "wrong". */
export function judgeMove(t, place) {
  const c = place.midi % 12;
  if (c === chroma(t.newFifth)) return "right";
  if (c === chroma(t.oldFifth)) return "same";
  if (c === chroma(t.root) || c === chroma(t.notes[1])) return "chord";
  return "wrong";
}

/** «¿Qué acorde es?»: la forma sin nombres y los cuatro tipos de la misma raíz. */
export function identifyQuestion(rng, instrument, stage = 3) {
  const kind = pick(kindsFor(stage), rng);
  const root = pick(ROOTS, rng);
  const names = KINDS.map((k) => chordName(root, k));
  const { choices, correct } = buildChoices(chordName(root, kind), names, rng, 4);
  return { type: "identify", instrument, root, kind, notes: notesOf(root, kind), ...formOf(instrument, root, kind, rng() < 0.5), choices, correct, answer: chordName(root, kind), explain: describe(root, kind) };
}

/** «¿Cuál suena?»: se oye; mayor, menor, disminuido o aumentado. */
export function earQuestion(rng, instrument, stage = 3) {
  const kind = pick(kindsFor(stage), rng);
  const root = pick(ROOTS, rng);
  const { choices, correct } = buildChoices(WORD[kind], KINDS.map((k) => WORD[k]), rng, 4);
  return { type: "ear", instrument, root, kind, notes: notesOf(root, kind), ...formOf(instrument, root, kind, rng() < 0.5), choices, correct, answer: WORD[kind], explain: describe(root, kind) };
}

/** Una pregunta al azar: mover la 5ª 40 %, nombrar 30 %, oído 30 %. En la etapa 3 salen los cuatro tipos. */
export function makeQuestion(rng = Math.random, instrument = "guitar", at = {}) {
  const stage = stageOf(at.round, at.rounds);
  const r = rng();
  if (r < 0.4) return moveQuestion(rng, instrument, stage);
  if (r < 0.7) return identifyQuestion(rng, instrument, stage);
  return earQuestion(rng, instrument, stage);
}
