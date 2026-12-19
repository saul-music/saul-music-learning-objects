// Lógica de «Tensiones»: 9, 11 y 13, y las alteradas b9, #9, #11 y b13. Sin DOM ni audio.
import { buildChoices, buildQuestion, identifyQuestion, joinNotes, midisOf, nameOf, noteAt, notesOf, pick, pickRoot } from "@saul-music/chord-core/theory";

export const POOL = ["7(b9)", "7(#9)", "7(b13)", "maj7#11", "madd11", "13", "m11", "9"];
const TENSIONS = { 9: { iv: "9M", from: "la 2ª" }, 11: { iv: "11P", from: "la 4ª" }, 13: { iv: "13M", from: "la 6ª" } };
const ALTERED = { b9: { iv: "9m", text: "la 9ª bajada medio tono" }, "#9": { iv: "9A", text: "la 9ª subida medio tono" }, "#11": { iv: "11A", text: "la 11ª subida medio tono" }, b13: { iv: "13m", text: "la 13ª bajada medio tono" } };
const ROOTS = ["C", "D", "E", "F", "G", "A", "Bb"];

/** ¿Qué nota es la 9ª, 11ª o 13ª? (son la 2ª, la 4ª y la 6ª una octava arriba). */
export function degreeQuestion(rng) {
  const t = pick(Object.keys(TENSIONS), rng);
  const root = pick(ROOTS, rng);
  const { iv, from } = TENSIONS[t];
  const answer = noteAt(root, iv);
  const base = { 9: ["2m", "3m", "4P"], 11: ["3M", "5P", "4A"], 13: ["6m", "7m", "5P"] }[t];
  const { choices, correct } = buildChoices(answer, base.map((i) => noteAt(root, i)), rng);
  return {
    type: "degree", eyebrow: `La ${t}ª`, big: `${root} → ?`, ask: `¿Qué nota es la ${t}ª de ${root}? (${from}, una octava arriba)`, choices, correct, answer, choiceKind: "note",
    explain: `La ${t}ª es ${from} una octava arriba: en ${root} es ${answer}.`,
  };
}

/** ¿Qué nota es la b9, #9, #11 o b13? */
export function alterQuestion(rng) {
  const t = pick(Object.keys(ALTERED), rng);
  const root = pick(["C", "D", "E", "G", "A", "F"], rng);
  const { iv, text } = ALTERED[t];
  const answer = noteAt(root, iv);
  const natural = { b9: "9M", "#9": "9M", "#11": "11P", b13: "13M" }[t];
  const { choices, correct } = buildChoices(answer, [noteAt(root, natural), noteAt(root, t.startsWith("#") ? iv === "9A" ? "3m" : "5P" : iv === "9m" ? "2M" : "6M"), noteAt(root, t === "b9" ? "2A" : t === "#9" ? "2m" : t === "#11" ? "5P" : "6M"), noteAt(root, t === "b13" ? "5A" : "4P")], rng);
  return {
    type: "alter", eyebrow: "Tensión alterada", big: `${root} → ?`, ask: `¿Qué nota es la ${t} sobre ${root}? (${text})`, choices, correct, answer, choiceKind: "note",
    explain: `La ${t} es ${text}: sobre ${root}, ${answer}.`,
  };
}

// «Arma el acorde» (O55): se piden raíz, 3ª, 7ª y la tensión; la 5ª (y la 9ª bajo una 11ª o 13ª) se puede omitir.
// Por sufijo: el nombre de cada intervalo que se pide y el de cada uno que se omite.
export const ARM = {
  9: { ask: ["raíz", "3ª", "7ª", "9ª"], skip: { "5P": "5ª" } },
  "7(b9)": { ask: ["raíz", "3ª", "7ª", "b9"], skip: { "5P": "5ª" } },
  "7(#9)": { ask: ["raíz", "3ª", "7ª", "#9"], skip: { "5P": "5ª" } },
  "7(b13)": { ask: ["raíz", "3ª", "7ª", "b13"], skip: { "5P": "5ª" } },
  "maj7#11": { ask: ["raíz", "3ª", "7ª", "#11"], skip: { "5P": "5ª" } },
  13: { ask: ["raíz", "3ª", "7ª", "13ª"], skip: { "5P": "5ª" } },
  m11: { ask: ["raíz", "3ª", "7ª", "11ª"], skip: { "5P": "5ª", "9M": "9ª" } },
  madd11: { ask: ["raíz", "3ª", "11ª"], skip: { "5P": "5ª" } },
};

/** Datos de una pregunta de armar, para `buildNotesQuiz`. */
export function armQuestion(rng, instrument = "guitar") {
  const suffix = pick(Object.keys(ARM), rng);
  const root = pickRoot(rng, suffix);
  const { ask, skip } = ARM[suffix];
  const all = notesOf(root, suffix);
  const skipped = Object.entries(skip).map(([iv, degree]) => ({ note: noteAt(root, iv), degree }));
  const notes = all.filter((n) => !skipped.some((o) => o.note === n));
  const name = nameOf(root, suffix);
  const list = ask.join(", ").replace(/, ([^,]+)$/, " y $1");
  return {
    type: "arm", instrument, root, suffix, name, notes, degrees: ask, optional: skipped, midis: midisOf(root, suffix),
    ask: `Toca ${list}`,
    explain: `${name} = ${joinNotes(all)}. Basta con ${joinNotes(notes)}.`,
  };
}

/** Una pregunta al azar con el instrumento: armar tocando 40 %, y el resto, las de teoría de siempre. */
export function makeInstrumentQuestion(rng = Math.random, instrument = "guitar") {
  return rng() < 0.4 ? armQuestion(rng, instrument) : makeQuestion(rng);
}

export function makeQuestion(rng = Math.random) {
  const r = rng();
  if (r < 0.2) return buildQuestion(rng, POOL, ["7(b9)", "7(#9)", "7(b13)", "maj7#11", "madd11", "13"]);
  if (r < 0.4) return identifyQuestion(rng, POOL, ["7(b9)", "7(#9)", "7(b13)", "maj7#11", "madd11", "13"]);
  if (r < 0.7) return degreeQuestion(rng);
  return alterQuestion(rng);
}
