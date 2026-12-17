// Bancos de preguntas del Avanzado (C93). Sin DOM ni audio. Cada lección usa un banco; las preguntas «arm» se juegan tocando
// el instrumento (mismo contrato que `armQuestion` de lo-sevenths) y las demás son de elegir. Acordes siempre con ejemplos
// inventados: nunca se nombran temas.
import { Interval, Note } from "tonal";
import { buildChoices, joinNotes, nameOf, pick } from "@saul-music/chord-core/theory";

export const ROUNDS = 10;
const ROOTS = ["C", "D", "E", "F", "G", "A", "Bb", "Eb"];
const clean = (notes) => notes.every((n) => !/bb|##|^(Cb|Fb|E#|B#)$/.test(n));

/** Acordes del Avanzado: intervalos, nombre y qué notas se arman tocando (`arm`, posiciones; se omiten la 5ª o la raíz a propósito). */
export const CHORDS = {
  9: { iv: ["1P", "3M", "5P", "7m", "9M"], arm: [0, 1, 3, 4] },
  m9: { iv: ["1P", "3m", "5P", "7m", "9M"], arm: [0, 1, 3, 4] },
  maj9: { iv: ["1P", "3M", "5P", "7M", "9M"], arm: [0, 1, 3, 4] },
  m11: { iv: ["1P", "3m", "5P", "7m", "9M", "11P"], arm: [0, 1, 3, 5] },
  "7(b9)": { iv: ["1P", "3M", "5P", "7m", "9m"], arm: [0, 1, 3, 4] },
  "7(#9)": { iv: ["1P", "3M", "5P", "7m", "9A"], arm: [0, 1, 3, 4] },
  "7(b13)": { iv: ["1P", "3M", "5P", "7m", "13m"], arm: [0, 1, 3, 4] },
  "7(#11)": { iv: ["1P", "3M", "5P", "7m", "11A"], arm: [0, 1, 3, 4] },
  13: { iv: ["1P", "3M", "5P", "7m", "13M"], arm: [0, 1, 3, 4] },
  "9sus4": { iv: ["1P", "4P", "5P", "7m", "9M"], arm: [0, 1, 3, 4] },
  "13sus4": { iv: ["1P", "4P", "5P", "7m", "13M"], arm: [0, 1, 3, 4] },
  "7sus4(b9)": { iv: ["1P", "4P", "5P", "7m", "9m"], arm: [0, 1, 3, 4] },
  "add#11": { iv: ["1P", "3M", "5P", "11A"], arm: [0, 1, 3] },
  "maj7(#11)": { iv: ["1P", "3M", "5P", "7M", "11A"], arm: [0, 1, 3, 4] },
};
const GRADE = { "1P": "raíz", "2M": "2ª", "3M": "3ª", "3m": "3ª", "4P": "4ª", "5P": "5ª", "7m": "7ª", "7M": "7ª", "9M": "9ª", "9m": "b9", "9A": "#9", "11P": "11ª", "11A": "#11", "13M": "13ª", "13m": "b13" };

export const notesOf = (root, suffix) => CHORDS[suffix].iv.map((i) => Note.transpose(root, i));
const midisFrom = (root, suffix) => CHORDS[suffix].iv.map((i) => Note.midi(`${root}3`) + Interval.semitones(i));
const rootsFor = (suffix) => ROOTS.filter((r) => clean(notesOf(r, suffix)));

/** Pregunta «arm» de un acorde: las notas de `arm` (sin 5ª), en cualquier octava. Con `bassGuide`, el bajo toca raíz, 3ª y 7ª. */
export function armChord(rng, suffix, instrument = "guitar", { bassGuide = false } = {}) {
  const root = pick(rootsFor(suffix), rng);
  const all = notesOf(root, suffix);
  const iv = CHORDS[suffix].iv;
  let idx = CHORDS[suffix].arm;
  if (bassGuide && instrument === "bass") idx = [0, 1, 3].filter((i) => i < iv.length);
  const notes = idx.map((i) => all[i]);
  const name = nameOf(root, suffix);
  const midis = idx.map((i) => midisFrom(root, suffix)[i]);
  return {
    type: "arm", instrument, root, suffix, name, notes, degrees: idx.map((i) => GRADE[iv[i]]), midis,
    explain: `${name} = ${joinNotes(all)}. Se toca sin la 5ª: ${joinNotes(notes)}.`,
  };
}

const pickN = (arr, n, rng) => [...arr].sort(() => rng() - 0.5).slice(0, n);
const ear = (root, suffix) => ({ label: `▶ Oír ${nameOf(root, suffix)}`, chords: [midisFrom(root, suffix)] });

// --- L3: cifrado y tocar sin raíz
export function readNameQuestion(rng) {
  const suffix = pick(["9", "m9", "maj9", "m11"], rng);
  const root = pick(rootsFor(suffix), rng);
  const answer = joinNotes(notesOf(root, suffix));
  const wrong = ["9", "m9", "maj9", "m11"].filter((s) => s !== suffix).map((s) => joinNotes(notesOf(root, s)));
  const { choices, correct } = buildChoices(answer, wrong, rng, 4);
  return { type: "read", eyebrow: "Leer el cifrado", big: nameOf(root, suffix), bigKind: "chord", ask: "¿Qué notas pide el nombre?", choices, correct, answer, choiceKind: "text", play: ear(root, suffix), playOnAnswer: true, explain: `${nameOf(root, suffix)} = ${answer}.` };
}
export const bankL3 = (rng, inst = "guitar") => (rng() < 0.5 ? armChord(rng, pick(["9", "m9", "maj9", "m11"], rng), inst, { bassGuide: true }) : readNameQuestion(rng));

// --- L5: el dominante según a dónde resuelve
const TARGET = { mayor: ["13", "7(#11)"], menor: ["7(b9)", "7(#9)", "7(b13)"] };
export function resolveTensionQuestion(rng) {
  const kind = pick(["mayor", "menor"], rng);
  const suffix = pick(TARGET[kind], rng);
  const root = pick(rootsFor(suffix), rng);
  const target = Note.transpose(root, "4P");
  const to = kind === "menor" ? `${target}m` : target;
  const answer = nameOf(root, suffix);
  const wrong = TARGET[kind === "mayor" ? "menor" : "mayor"].map((s) => nameOf(root, s));
  const { choices, correct } = buildChoices(answer, wrong, rng, 4);
  return { type: "resolve", eyebrow: "A dónde resuelve", big: `${nameOf(root, "7")} → ${to}`, ask: `El V7 va a ${to}. ¿Qué dominante le queda mejor?`, choices, correct, answer, choiceKind: "chord", explain: `Hacia un acorde ${kind} suenan ${kind === "mayor" ? "13 y #11 (luminosas)" : "b9, #9 y b13 (oscuras)"}: ${answer}.` };
}
export const bankL5 = (rng, inst = "guitar") => (rng() < 0.45 ? armChord(rng, pick(["13", "7(#11)", "7(b9)", "7(#9)", "7(b13)"], rng), inst) : resolveTensionQuestion(rng));

// --- L6: suspensiones y color lidio
const COLOR = { "9sus4": "color", "13sus4": "color", "7sus4(b9)": "resuelve", "add#11": "color", "maj7(#11)": "color" };
/** ¿Este acorde resuelve o se queda como color? */
export function susRoleQuestion(rng) {
  const suffix = pick(Object.keys(COLOR), rng);
  const root = pick(rootsFor(suffix), rng);
  const answer = COLOR[suffix] === "color" ? "Se queda como color" : "Pide resolver";
  const choices = [answer, answer === "Pide resolver" ? "Se queda como color" : "Pide resolver"];
  const correct = choices.indexOf(answer);
  const why = COLOR[suffix] === "color" ? "no tiene tercera ni 7ª que empujen: sirve de color" : "el b9 y la 7ª piden caer en el acorde de resolución";
  return { type: "role", eyebrow: "¿Color o paso?", big: nameOf(root, suffix), bigKind: "chord", ask: "¿Qué hace este acorde?", choices, correct, answer, choiceKind: "text", play: ear(root, suffix), playOnAnswer: true, explain: `${nameOf(root, suffix)} = ${joinNotes(notesOf(root, suffix))}: ${why}.` };
}
export const bankL6 = (rng, inst = "guitar") => (rng() < 0.55 ? armChord(rng, pick(["9sus4", "13sus4", "7sus4(b9)", "add#11", "maj7(#11)"], rng), inst) : susRoleQuestion(rng));

export const BANKS3 = { 3: bankL3, 5: bankL5, 6: bankL6 };
