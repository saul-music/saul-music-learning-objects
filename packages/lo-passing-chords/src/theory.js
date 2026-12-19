// Lógica de «Acordes de paso»: dim7, m7b5, aug y mmaj7. Sin DOM ni audio.
import { Note } from "tonal";
import { buildChoices, buildQuestion, differenceQuestion, earQuestion, identifyQuestion, midisOf, nameOf, noteAt, notesOf, pick, pickRoot } from "@saul-music/chord-core/theory";

export const POOL = ["dim7", "m7b5", "aug", "mmaj7", "m7"];

/** El dim7 se repite cada 3 semitonos; el aug, cada 4. */
export function distanceQuestion(rng, suffix = pick(["dim7", "aug"], rng)) {
  const root = pickRoot(rng, suffix);
  const answer = suffix === "dim7" ? "3" : "4";
  const { choices, correct } = buildChoices(answer, ["2", "3", "4", "5"], rng);
  return {
    type: "distance", eyebrow: "Simetría", big: nameOf(root, suffix), bigKind: "chord", ask: "Entre cada nota del acorde y la siguiente, ¿cuántos semitonos hay?", choices, correct, answer, choiceKind: "number",
    visualAnswered: { kind: "text", lines: [notesOf(root, suffix).join(" – ")] },
    explain: suffix === "dim7" ? `El dim7 apila terceras menores (3 semitonos): ${notesOf(root, suffix).join(" – ")}.` : `El aumentado apila terceras mayores (4 semitonos): ${notesOf(root, suffix).join(" – ")}.`,
  };
}

/** Cada cuántos semitonos se repiten las mismas notas (dim7: 3; aug: 4); vale para cualquier instrumento (O30). */
export function twinQuestion(rng, suffix = pick(["dim7", "aug"], rng)) {
  const step = suffix === "dim7" ? "3m" : "3M";
  const root = pickRoot(rng, suffix, ["C", "D", "E", "F", "G", "A", "B", "Eb", "F#", "Ab"].filter((r) => notesOf(noteAt(r, step), suffix).every((n) => !/bb|##|^(Cb|Fb|E#|B#)$/.test(n))));
  const twin = noteAt(root, step);
  const answer = nameOf(twin, suffix);
  const wrong = [nameOf(noteAt(root, "2M"), suffix), nameOf(noteAt(root, "4P"), suffix), nameOf(noteAt(root, "5P"), suffix), nameOf(noteAt(root, "2m"), suffix)];
  const { choices, correct } = buildChoices(answer, wrong, rng);
  return {
    type: "twin", eyebrow: "Mismas notas", big: nameOf(root, suffix), bigKind: "chord", ask: "Suena igual que otro acorde de la misma familia. ¿Cuál?", choices, correct, answer, choiceKind: "chord",
    play: { label: `▶ Oír ${nameOf(root, suffix)} y ${answer}`, chords: [midisOf(root, suffix), midisOf(twin, suffix)], gap: 1.5 }, playOnAnswer: true,
    explain: `${nameOf(root, suffix)} y ${answer} tienen las mismas notas (${notesOf(root, suffix).join(" – ")}): ${suffix === "dim7" ? "el dim7 se repite cada 3 semitonos" : "el aumentado se repite cada 4 semitonos"}.`,
  };
}

/** El ii–V–i de una tonalidad menor: [tonalidad, m7b5, V7]. */
export const CADENCES = [["A", "B", "E"], ["D", "E", "A"], ["E", "F#", "B"], ["G", "A", "D"], ["C", "D", "G"], ["B", "C#", "F#"]];

/** El m7b5 prepara el menor: ¿a qué acorde vas después del V7? Antes de responder no suena la llegada. */
export function cadenceQuestion(rng) {
  const [tonic, two, five] = pick(CADENCES, rng);
  const answer = nameOf(tonic, "m");
  const wrong = [nameOf(tonic, ""), nameOf(two, "m"), nameOf(five, "m"), nameOf(noteAt(tonic, "3m"), "m")];
  const { choices, correct } = buildChoices(answer, wrong, rng);
  const before = [midisOf(two, "m7b5"), midisOf(five, "7")];
  const names = `${nameOf(two, "m7b5")} → ${nameOf(five, "7")}`;
  return {
    type: "cadence", eyebrow: "A dónde lleva", big: names, ask: "¿En qué acorde suele descansar este paso?", choices, correct, answer, choiceKind: "chord",
    play: { label: "▶ Oír los dos acordes", chords: before }, playAnswer: { chords: [...before, midisOf(tonic, "m")] },
    explain: `${names} → ${answer}: es el paso típico de una tonalidad menor. El m7b5 prepara, el 7 empuja y ${answer} es el descanso.`,
  };
}

/** Qué tipos de pregunta admite cada acorde. */
const KINDS = {
  dim7: ["build", "identify", "ear", "distance", "twin"],
  m7b5: ["build", "identify", "ear", "difference", "cadence"],
  aug: ["build", "identify", "ear", "difference", "distance", "twin"],
  mmaj7: ["build", "identify", "ear", "difference"],
};
const PAIRS = { m7b5: ["m7", "m7b5"], aug: ["", "aug"], mmaj7: ["m7", "mmaj7"] };

/** 7 de cada 10 preguntas son de dim7 o m7b5, los que más aparecen en los temas. */
export function makeQuestion(rng = Math.random) {
  const suffix = pick(rng() < 0.7 ? ["dim7", "m7b5"] : ["aug", "mmaj7"], rng);
  const make = {
    build: () => buildQuestion(rng, POOL, [suffix]),
    identify: () => identifyQuestion(rng, POOL, [suffix]),
    ear: () => earQuestion(rng, POOL, [suffix]),
    difference: () => differenceQuestion(rng, [PAIRS[suffix]]),
    distance: () => distanceQuestion(rng, suffix),
    twin: () => twinQuestion(rng, suffix),
    cadence: () => cadenceQuestion(rng),
  };
  return { ...make[pick(KINDS[suffix], rng)](), focus: suffix };
}
