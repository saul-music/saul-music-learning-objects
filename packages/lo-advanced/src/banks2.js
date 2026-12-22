// Bancos de las lecciones 1, 2, 4, 7, 8, 9 y 10 del Avanzado (C93). Sin DOM ni audio; ejemplos inventados.
import { Interval, Key, Note } from "tonal";
import { buildChoices, joinNotes, nameOf, pick, shuffle } from "@saul-music/chord-core/theory";
import { notesOf as advNotes, CHORDS } from "./theory.js";

const BASIC = {
  "": ["1P", "3M", "5P"], m: ["1P", "3m", "5P"], 7: ["1P", "3M", "5P", "7m"], m7: ["1P", "3m", "5P", "7m"], maj7: ["1P", "3M", "5P", "7M"],
  m7b5: ["1P", "3m", "5d", "7m"], dim: ["1P", "3m", "5d"], "7(b9)": ["1P", "3M", "5P", "7m", "9m"],
};
const ivOf = (s) => BASIC[s] ?? CHORDS[s].iv;
export const chordNotes = (root, s) => ivOf(s).map((i) => Note.transpose(root, i));
export const chordMidis = (root, s, bass) => {
  const r = Note.midi(`${root}3`);
  const up = ivOf(s).map((i) => r + Interval.semitones(i));
  return bass ? [Note.midi(`${bass}2`), ...up] : up;
};
const play = (label, list, gap = 1.2) => ({ label, chords: list, gap });
const MAJ = ["C", "D", "E", "F", "G", "A", "Bb"];
const GRADES = ["I", "II", "III", "IV", "V", "VI", "VII"];
const ROMAN_FN = { 1: "Casa", 6: "Casa", 3: "Casa", 4: "Viaje", 2: "Viaje", 5: "Tensión", 7: "Tensión" };
const FUNCTIONS = ["Casa", "Viaje", "Tensión"];
const SEVENTH = ["maj7", "m7", "m7", "maj7", "7", "m7", "m7b5"];

/** Notas de los siete grados de una tonalidad mayor y su acorde de séptima apilando terceras. */
export function fieldOf(key) {
  const scale = Key.majorKey(key).scale;
  return scale.map((root, i) => ({ degree: i + 1, root, suffix: SEVENTH[i], name: nameOf(root, SEVENTH[i]), notes: [0, 2, 4, 6].map((k) => scale[(i + k) % 7]) }));
}

// --- L1: escala y campo armónico
export function armScale(rng, instrument = "guitar") {
  const key = pick(MAJ, rng);
  const scale = Key.majorKey(key).scale;
  const base = Note.midi(`${key}3`);
  const midis = scale.map((_, i) => base + [0, 2, 4, 5, 7, 9, 11][i]);
  return { type: "arm", instrument, root: key, suffix: "", name: `${key} mayor`, eyebrow: "Arma la escala", bigKind: "text", ask: "Toca las 7 notas de la escala", recapVerb: "Toca la escala de", replayLabel: "▶ Oír la escala", doneLabel: "completa", notes: scale, midis, explain: `La escala de ${key} mayor: ${joinNotes(scale)}.` };
}
export function armDegree(rng, instrument = "guitar") {
  const key = pick(MAJ, rng);
  const f = pick(fieldOf(key), rng);
  const iv = ivOf(f.suffix);
  const base = Note.midi(`${f.root}3`);
  return { type: "arm", instrument, root: f.root, suffix: f.suffix, name: f.name, notes: f.notes, degrees: ["raíz", "3ª", "5ª", "7ª"], midis: iv.map((i) => base + Interval.semitones(i)), explain: `El grado ${GRADES[f.degree - 1]} de ${key} mayor es ${f.name} = ${joinNotes(f.notes)}.` };
}
export function fieldQuestion(rng) {
  const key = pick(MAJ, rng);
  const f = pick(fieldOf(key), rng);
  const wrong = fieldOf(key).filter((x) => x.degree !== f.degree).map((x) => x.name);
  const { choices, correct } = buildChoices(f.name, wrong, rng, 4);
  return { type: "field", eyebrow: `Campo armónico de ${key}`, big: GRADES[f.degree - 1], ask: `En ${key} mayor, ¿qué acorde de séptima es el grado ${GRADES[f.degree - 1]}?`, choices, correct, answer: f.name, choiceKind: "chord", explain: `Se apilan terceras sobre ${f.root} sin salir de la escala: ${f.name} = ${joinNotes(f.notes)}.` };
}
export const bankL1 = (rng, inst = "guitar") => { const r = rng(); return r < 0.25 ? armScale(rng, inst) : r < 0.6 ? armDegree(rng, inst) : fieldQuestion(rng); };

// --- L2: funciones
export function functionQuestion(rng) {
  const key = pick(MAJ, rng);
  const f = pick(fieldOf(key).filter((x) => x.degree !== 3 && x.degree !== 7), rng);
  const answer = ROMAN_FN[f.degree];
  const { choices, correct } = buildChoices(answer, FUNCTIONS.filter((x) => x !== answer), rng, 3);
  return { type: "function", eyebrow: `En ${key} mayor`, big: f.name, bigKind: "chord", ask: "¿Qué función cumple este acorde?", choices, correct, answer, choiceKind: "text", play: play(`▶ Oír ${f.name}`, [chordMidis(f.root, f.suffix)]), playOnAnswer: true, explain: `${f.name} es el grado ${GRADES[f.degree - 1]}: ${answer.toLowerCase()}. ${answer === "Casa" ? "Es donde se descansa." : answer === "Viaje" ? "Sale de casa y va hacia la tensión." : "Pide volver a casa."}` };
}
export function earFunctionQuestion(rng) {
  const key = pick(MAJ, rng);
  const f = fieldOf(key);
  // Suenan la casa (I), el viaje (IV) y la tensión (V) en orden al azar, y se pide una de las tres: no siempre la tensión.
  const roles = [
    { f: f[0], ask: "¿Cuál es la casa, donde se descansa?" },
    { f: f[3], ask: "¿Cuál es el viaje, el que sale de casa?" },
    { f: f[4], ask: "¿Cuál es la tensión que pide volver a casa?" },
  ];
  const want = pick(roles, rng);
  const picks = shuffle(roles.map((r) => r.f), rng);
  const answer = want.f.name;
  const { choices, correct } = buildChoices(answer, roles.filter((r) => r !== want).map((r) => r.f.name), rng, 3);
  return { type: "ear-function", eyebrow: "De oído", big: "♪", ask: `Suenan ${picks.map((p) => p.name).join(", ")}. ${want.ask}`, choices, correct, answer, choiceKind: "chord", play: play("▶ Oír los tres", picks.map((p) => chordMidis(p.root, p.suffix)), 1.4), autoplay: true, explain: `${f[0].name} es casa, ${f[3].name} es viaje y ${f[4].name} es la tensión: el V pide volver a casa.` };
}
export const bankL2 = (rng) => (rng() < 0.55 ? functionQuestion(rng) : earFunctionQuestion(rng));

// --- L4: ii–V–I
export function cadenceQuestion(rng) {
  const minor = rng() < 0.5;
  const k = pick(["C", "D", "E", "F", "G", "A"], rng);
  const bars = minor
    ? [[Note.transpose(k, "2M"), "m7b5"], [Note.transpose(k, "5P"), "7(b9)"], [k, "m7"]]
    : [[Note.transpose(k, "2M"), "m7"], [Note.transpose(k, "5P"), "7"], [k, "maj7"]];
  const missing = pick([0, 1, 2], rng);
  const answer = nameOf(...bars[missing]);
  const wrongs = [nameOf(bars[missing][0], bars[(missing + 1) % 3][1]), nameOf(Note.transpose(bars[missing][0], "2M"), bars[missing][1]), nameOf(Note.transpose(bars[missing][0], "5P"), bars[missing][1]), nameOf(Note.transpose(bars[missing][0], "3m"), bars[missing][1])].filter((w) => w !== answer);
  const { choices, correct } = buildChoices(answer, wrongs, rng, 4);
  const shown = bars.map((b, i) => (i === missing ? "?" : nameOf(...b)));
  return { type: "cadence", eyebrow: minor ? "ii–V–I menor" : "ii–V–I mayor", big: shown.join(" · "), ask: `Completa la cadena en ${k}${minor ? " menor" : " mayor"}.`, choices, correct, answer, choiceKind: "chord", play: play("▶ Oír la cadena", bars.map((b) => chordMidis(...b)), 1.3), playOnAnswer: true, explain: `${bars.map((b) => nameOf(...b)).join(" → ")}: ${minor ? "el semidisminuido y el V7(b9) llevan a la menor" : "el ii y el V7 llevan a casa"}.` };
}
export const bankL4 = (rng) => cadenceQuestion(rng);

// --- L7: prestados y sustitutos
export function secondaryQuestion(rng) {
  const key = pick(["C", "G", "D", "F"], rng);
  const f = fieldOf(key);
  const target = pick([f[1], f[4], f[5]], rng);
  const dom = nameOf(Note.transpose(target.root, "5P"), "7");
  const wrong = [f[0], f[3], f[2]].map((x) => nameOf(Note.transpose(x.root, "5P"), "7")).filter((w) => w !== dom);
  const { choices, correct } = buildChoices(dom, wrong, rng, 4);
  return { type: "secondary", eyebrow: "Dominante secundario", big: target.name, bigKind: "chord", ask: `En ${key} mayor, ¿qué dominante lleva a ${target.name}?`, choices, correct, answer: dom, choiceKind: "chord", play: play("▶ Oír el salto", [chordMidis(Note.transpose(target.root, "5P"), "7"), chordMidis(target.root, target.suffix)], 1.4), playOnAnswer: true, explain: `${dom} está una 5ª arriba de ${target.root}: es su V7, un dominante prestado de su propia tonalidad.` };
}
export function tritoneQuestion(rng) {
  const r = pick(["G", "C", "D", "A", "E", "F"], rng);
  const sub = Note.transpose(r, "5d");
  const answer = nameOf(sub.replace("Gb", "F#").replace("Db", "Db"), "7");
  const wrong = [nameOf(Note.transpose(r, "4P"), "7"), nameOf(Note.transpose(r, "2M"), "7"), nameOf(Note.transpose(r, "3M"), "7")];
  const { choices, correct } = buildChoices(answer, wrong, rng, 4);
  return { type: "tritone", eyebrow: "Sustitución por tritono", big: nameOf(r, "7"), bigKind: "chord", ask: `¿Qué dominante comparte la 3ª y la 7ª con ${nameOf(r, "7")}?`, choices, correct, answer, choiceKind: "chord", explain: `${answer} está a un tritono (3 tonos) de ${nameOf(r, "7")}. La 3ª de uno es la 7ª del otro y al revés: se pueden cambiar.` };
}
export function borrowedQuestion(rng) {
  const k = pick(["C", "G", "D", "F"], rng);
  const bor = [nameOf(Note.transpose(k, "4P"), "m"), nameOf(Note.transpose(k, "6m"), ""), nameOf(Note.transpose(k, "7m"), "")];
  const dia = [nameOf(Note.transpose(k, "2M"), "m"), nameOf(Note.transpose(k, "3M"), "m"), nameOf(Note.transpose(k, "6M"), "m")];
  const answer = pick(bor, rng);
  const { choices, correct } = buildChoices(answer, pickN(dia, 3, rng), rng, 4);
  return { type: "borrowed", eyebrow: "Acorde prestado", big: `${k} mayor`, ask: `Tres acordes son de ${k} mayor. ¿Cuál se presta de ${k} menor?`, choices, correct, answer, choiceKind: "chord", explain: `${answer} no está en ${k} mayor: viene de ${k} menor. Su sonido oscurece un momento el color de casa.` };
}
const pickN = (a, n, rng) => [...a].sort(() => rng() - 0.5).slice(0, n);
export const bankL7 = (rng) => { const r = rng(); return r < 0.4 ? secondaryQuestion(rng) : r < 0.7 ? tritoneQuestion(rng) : borrowedQuestion(rng); };

// --- L8: bajos
export function bassTonesQuestion(rng) {
  const root = pick(["C", "D", "E", "F", "G", "A"], rng);
  const s = pick(["7", "m7", "maj7"], rng);
  const idx = pick([1, 3], rng);
  const bass = chordNotes(root, s)[idx];
  const name = `${nameOf(root, s)}/${bass}`;
  const answer = idx === 1 ? "La 3ª" : "La 7ª";
  const { choices, correct } = buildChoices(answer, ["La raíz", "La 5ª"], rng, 3);
  return { type: "bass-role", eyebrow: "Bajo con tensión", big: name, bigKind: "chord", ask: "¿Qué nota del acorde suena en el bajo?", choices, correct, answer, choiceKind: "text", play: play(`▶ Oír ${name}`, [chordMidis(root, s, bass)]), playOnAnswer: true, explain: `${name}: el acorde es ${nameOf(root, s)} (${joinNotes(chordNotes(root, s))}) y el bajo toca ${bass}, su ${idx === 1 ? "3ª" : "7ª"}.` };
}
export function armSlashTension(rng, instrument = "guitar") {
  const root = pick(["C", "D", "E", "F", "G", "A"], rng);
  const s = pick(["7", "m7"], rng);
  const all = chordNotes(root, s);
  const bass = all[pick([1, 3], rng)];
  const notes = [bass, ...all.filter((n) => n !== bass && n !== all[2])];
  const name = `${nameOf(root, s)}/${bass}`;
  return { type: "arm", instrument, root, suffix: s, name, bass, first: bass, notes, degrees: notes.map((n) => (n === bass ? "bajo" : n === all[0] ? "raíz" : n === all[1] ? "3ª" : "7ª")), midis: chordMidis(root, s, bass), explain: `${name} = ${nameOf(root, s)} con ${bass} en el bajo (sin la 5ª).` };
}
export const bankL8 = (rng, inst = "guitar") => (rng() < 0.5 ? armSlashTension(rng, inst) : bassTonesQuestion(rng));

// --- L9: compases
const METERS = [["6/8", 2, "negras con punto"], ["9/8", 3, "negras con punto"], ["12/8", 4, "negras con punto"]];
export function meterQuestion(rng) {
  const [m, beats] = pick(METERS, rng);
  const answer = String(beats);
  const { choices, correct } = buildChoices(answer, ["2", "3", "4", "6", "8", "12"].filter((x) => x !== answer), rng, 4);
  return { type: "meter", eyebrow: `Compás ${m}`, big: m, ask: `En ${m}, ¿cuántos pulsos grandes (negras con punto) hay por compás?`, choices, correct, answer, choiceKind: "number", explain: `${m} tiene ${m.split("/")[0]} corcheas agrupadas de tres en tres: ${beats} pulsos de negra con punto.` };
}
export function tempoQuestion(rng) {
  const dotted = pick([48, 60, 64, 72, 80], rng);
  const answer = String(dotted * 1.5);
  const { choices, correct } = buildChoices(answer, [dotted * 2, dotted * 3, dotted * 1.25, dotted * 0.75].map(String), rng, 4);
  return { type: "tempo", eyebrow: "La figura del pulso", big: `♩. = ${dotted}`, ask: "Si el pulso pasa a negra (♩), sin cambiar la velocidad, ¿cuánto vale?", choices, correct, answer, choiceKind: "number", explain: `Una negra con punto dura 3 corcheas y una negra, 2: ♩. = ${dotted} equivale a ♩ = ${dotted * 1.5}.` };
}
export function halvesQuestion(rng) {
  const n = pick([2, 3], rng);
  const bar = n === 2 ? "C&G" : "C-G&D";
  const answer = n === 2 ? "2 acordes" : "3 acordes";
  const { choices, correct } = buildChoices(answer, ["1 acorde", n === 2 ? "3 acordes" : "2 acordes", "4 acordes"], rng, 4);
  return { type: "halves", eyebrow: "Mitades con &", big: bar, bigKind: "chord", ask: "¿Cuántos acordes hay en este compás de 4/4?", choices, correct, answer, choiceKind: "text", explain: `${bar}: el «&» parte un tiempo en dos mitades, cada una con su acorde.` };
}
export const bankL9 = (rng) => { const r = rng(); return r < 0.4 ? meterQuestion(rng) : r < 0.75 ? tempoQuestion(rng) : halvesQuestion(rng); };

// --- L10: estudia un tema (progresiones inventadas)
export function themeQuestion(rng) {
  const key = pick(["C", "D", "E", "F", "G", "A"], rng);
  const prog = [[Note.transpose(key, "2M"), "m7"], [Note.transpose(key, "5P"), "7(b9)"], [key, "maj7"], [Note.transpose(key, "6M"), "m7"]];
  const names = prog.map((b) => nameOf(...b));
  const kind = pick(["fn", "simple"], rng);
  if (kind === "simple") {
    const answer = nameOf(Note.transpose(key, "5P"), "");
    const { choices, correct } = buildChoices(answer, [nameOf(key, ""), nameOf(Note.transpose(key, "4P"), ""), nameOf(Note.transpose(key, "2M"), "m")], rng, 4);
    return { type: "simplify", eyebrow: "La Simplificada", big: names.join(" · "), ask: `La Simplificada deja ${names[1]} sin extensiones. ¿Cómo queda?`, choices, correct, answer, choiceKind: "chord", explain: `Sin extensiones ni bajos, ${names[1]} queda como ${answer}: la Simplificada conserva el acorde y quita el color.` };
  }
  const answer = "Tensión";
  const { choices, correct } = buildChoices(answer, ["Casa", "Viaje"], rng, 3);
  return { type: "theme", eyebrow: "Estudia el tema", big: names.join(" · "), ask: `En ${key} mayor, ¿qué función cumple ${names[1]}?`, choices, correct, answer, choiceKind: "text", play: play("▶ Oír el tema", prog.map((b) => chordMidis(...b)), 1.3), playOnAnswer: true, explain: `${names.join(" → ")}: ii, V7(b9), I y vi. ${names[1]} es el V: tensión que pide volver a ${names[2]}.` };
}
export const bankL10 = (rng) => themeQuestion(rng);
