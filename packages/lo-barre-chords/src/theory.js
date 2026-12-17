// Lógica de «Cejilla en movimiento»: la forma de E y la de A, movidas por el mástil. Sin DOM ni audio.
// Con el instrumento (O30), la misma idea —una forma movida conserva su tipo y cambia de nombre—:
// - bajo: el patrón de arpegio con la raíz en la 4ª cuerda (como la 6ª de la guitarra) o en la 3ª (como la 5ª);
// - teclado: «el acorde en movimiento», C o A subidos N semitonos.
import { buildChoices, pick } from "@saul-music/chord-core/theory";
import { bassPattern } from "@saul-music/lo-kit";
import { Note } from "tonal";

const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const nameAt = (semitone) => NAMES[((semitone % 12) + 12) % 12];

/** Las formas con cejilla: la de E (raíz en la cuerda 6) y la de A (raíz en la cuerda 5). */
export const FORMS = {
  E: { label: "E", string: 6, rootPc: 4, frets: { major: (n) => [n, n + 2, n + 2, n + 1, n, n], minor: (n) => [n, n + 2, n + 2, n, n, n], seven: (n) => [n, n + 2, n, n + 1, n, n], minor7: (n) => [n, n + 2, n, n, n, n] }, fingers: { major: [1, 3, 4, 2, 1, 1], minor: [1, 3, 4, 1, 1, 1], seven: [1, 3, 1, 2, 1, 1], minor7: [1, 3, 1, 1, 1, 1] }, changing: 3 },
  A: { label: "A", string: 5, rootPc: 9, frets: { major: (n) => [-1, n, n + 2, n + 2, n + 2, n], minor: (n) => [-1, n, n + 2, n + 2, n + 1, n], seven: (n) => [-1, n, n + 2, n, n + 2, n], minor7: (n) => [-1, n, n + 2, n, n + 1, n] }, fingers: { major: [0, 1, 2, 3, 4, 1], minor: [0, 1, 3, 4, 2, 1], seven: [0, 1, 3, 1, 4, 1], minor7: [0, 1, 3, 1, 2, 1] }, changing: 2 },
};

/** Diagrama de una forma con cejilla en el traste `fret`. */
export const shapeOf = (form, quality, fret) => ({ f: FORMS[form].frets[quality](fret), d: FORMS[form].fingers[quality], b: [fret] });
export const rootOf = (form, fret) => nameAt(FORMS[form].rootPc + fret);
const SUFFIX = { major: "", minor: "m", seven: "7", minor7: "m7" };
const QUALITY_LABEL = { major: "", minor: " menor", seven: " con 7", minor7: " menor con 7" };
/** Las cuatro calidades que se mueven con cejilla en la guitarra (O49): mayor, menor, 7 y m7. */
export const GUITAR_QUALITIES = ["major", "minor", "seven", "minor7"];
export const nameOf = (form, quality, fret) => `${rootOf(form, fret)}${SUFFIX[quality] ?? ""}`;
const FRETS = [1, 2, 3, 4, 5, 6, 7];


/** Dado el diagrama (forma y traste), ¿qué acorde es? */
export function nameQuestion(rng) {
  const form = pick(["E", "A"], rng);
  const quality = pick(GUITAR_QUALITIES, rng);
  const fret = pick(FRETS, rng);
  const answer = nameOf(form, quality, fret);
  const other = quality === "major" ? "seven" : quality === "minor" ? "minor7" : quality === "seven" ? "major" : "minor";
  const wrong = [nameOf(form, quality, fret + 1), nameOf(form, quality, fret - 1), nameOf(form, other, fret), nameOf(form === "E" ? "A" : "E", quality, fret)];
  const { choices, correct } = buildChoices(answer, wrong, rng);
  return {
    type: "name", form, quality, fret, eyebrow: `Forma de ${form} · cejilla en el traste ${fret}`, big: "?", ask: "¿Qué acorde es?", choices, correct, answer, choiceKind: "chord",
    shape: shapeOf(form, quality, fret),
    explain: `Cuerda ${FORMS[form].string}, traste ${fret}: ${rootOf(form, fret)}. La forma de ${form}${QUALITY_LABEL[quality]} da ${answer}.`,
  };
}

/** ¿En qué traste va la cejilla para tocar tal acorde con tal forma? */
export function fretQuestion(rng) {
  const form = pick(["E", "A"], rng);
  const quality = pick(GUITAR_QUALITIES, rng);
  const fret = pick(FRETS, rng);
  const answer = String(fret);
  const { choices, correct } = buildChoices(answer, [fret + 1, fret - 1, fret + 2, fret - 2].filter((n) => n >= 1 && n <= 9).map(String), rng);
  return {
    type: "fret", form, quality, fret, eyebrow: `Con la forma de ${form}${QUALITY_LABEL[quality]}`, big: nameOf(form, quality, fret), bigKind: "chord", ask: "¿En qué traste va la cejilla?", choices, correct, answer, choiceKind: "number",
    explain: `La raíz está en la cuerda ${FORMS[form].string}: en el traste ${fret} suena ${rootOf(form, fret)}. Ahí va la cejilla.`,
  };
}

/** Mayor a menor con cejilla: ¿qué cuerda baja medio tono? */
export function changeQuestion(rng) {
  const form = pick(["E", "A"], rng);
  const fret = pick(FRETS, rng);
  const answer = `La cuerda ${FORMS[form].changing}`;
  const { choices, correct } = buildChoices(answer, ["La cuerda 1", "La cuerda 2", "La cuerda 3", "La cuerda 4", "La cuerda 6"].filter((x) => x !== answer), rng);
  return {
    type: "change", form, fret, eyebrow: "De mayor a menor", big: "?", ask: "La 3ª baja medio tono. ¿Qué cuerda cambia?", choices, correct, answer, choiceKind: "text",
    shape: shapeOf(form, "major", fret), shapeAnswered: shapeOf(form, "minor", fret),
    explain: `La 3ª está en la cuerda ${FORMS[form].changing}: baja del traste ${fret + (form === "E" ? 1 : 2)} al ${fret + (form === "E" ? 0 : 1)}.`,
  };
}

// --- bajo: el patrón movible

export const BASS_FORMS = { E: { string: 4, rootPc: 4, changing: 3 }, A: { string: 3, rootPc: 9, changing: 2 } };
const BASS_FRETS = [2, 3, 4, 5, 6, 7, 8, 9]; // desde el 2: en menor la 3ª queda dos trastes antes de la raíz
export const bassPatternOf = (form, quality, fret) => bassPattern(BASS_FORMS[form].string, fret, quality);
const minorWord = (quality) => (quality === "minor" ? " menor" : "");

export function bassNameQuestion(rng) {
  const form = pick(["E", "A"], rng);
  const quality = pick(["major", "minor"], rng);
  const fret = pick(BASS_FRETS, rng);
  const answer = nameOf(form, quality, fret);
  const wrong = [nameOf(form, quality, fret + 1), nameOf(form, quality, fret - 1), nameOf(form, quality === "major" ? "minor" : "major", fret), nameOf(form === "E" ? "A" : "E", quality, fret)];
  const { choices, correct } = buildChoices(answer, wrong, rng);
  const string = BASS_FORMS[form].string;
  return {
    type: "name", instrument: "bass", form, quality, fret, eyebrow: `Raíz en la ${string}ª cuerda · traste ${fret}`, big: "?", ask: "¿Qué acorde es?", choices, correct, answer, choiceKind: "chord",
    dots: bassPatternOf(form, quality, fret),
    explain: `Cuerda ${string}, traste ${fret}: ${rootOf(form, fret)}. El patrón${minorWord(quality)} da ${answer}.`,
  };
}

export function bassFretQuestion(rng) {
  const form = pick(["E", "A"], rng);
  const quality = pick(["major", "minor"], rng);
  const fret = pick(BASS_FRETS, rng);
  const answer = String(fret);
  const { choices, correct } = buildChoices(answer, [fret + 1, fret - 1, fret + 2, fret - 2].filter((n) => n >= 1 && n <= 11).map(String), rng);
  const string = BASS_FORMS[form].string;
  return {
    type: "fret", instrument: "bass", form, quality, fret, eyebrow: `Con la raíz en la ${string}ª cuerda`, big: nameOf(form, quality, fret), bigKind: "chord", ask: "¿En qué traste va la raíz?", choices, correct, answer, choiceKind: "number",
    dots: bassPatternOf(form, quality, fret),
    explain: `En la cuerda ${string}, el traste ${fret} es ${rootOf(form, fret)}: ahí empieza el patrón.`,
  };
}

export function bassChangeQuestion(rng) {
  const form = pick(["E", "A"], rng);
  const fret = pick(BASS_FRETS, rng);
  const { string, changing } = BASS_FORMS[form];
  const answer = `La cuerda ${changing}`;
  const { choices, correct } = buildChoices(answer, ["La cuerda 1", "La cuerda 2", "La cuerda 3", "La cuerda 4"].filter((x) => x !== answer), rng);
  return {
    type: "change", instrument: "bass", form, fret, eyebrow: "De mayor a menor", big: "?", ask: "La 3ª baja medio tono. ¿Qué cuerda cambia?", choices, correct, answer, choiceKind: "text",
    dots: bassPatternOf(form, "major", fret), dotsAnswered: bassPatternOf(form, "minor", fret),
    explain: `La 3ª está en la cuerda ${changing}: baja del traste ${fret - 1} al ${fret - 2}.`,
  };
}

// --- teclado: el acorde en movimiento

export const KEY_FORMS = { C: { rootPc: 0 }, A: { rootPc: 9 } };
const SHIFTS = [1, 2, 3, 4, 5, 6, 7];
const THIRD = { major: 4, minor: 3 };
/** Las teclas de un acorde de partida (C3 o A3) subido `shift` semitonos. */
export const keyChordOf = (form, quality, shift) => {
  const root = 48 + KEY_FORMS[form].rootPc + shift;
  return [root, root + THIRD[quality], root + 7];
};
export const keyNameOf = (form, quality, shift) => `${nameAt(KEY_FORMS[form].rootPc + shift)}${quality === "minor" ? "m" : ""}`;
const fromName = (form, quality) => keyNameOf(form, quality, 0);

export function keyNameQuestion(rng) {
  const form = pick(["C", "A"], rng);
  const quality = pick(["major", "minor"], rng);
  const shift = pick(SHIFTS, rng);
  const answer = keyNameOf(form, quality, shift);
  const wrong = [keyNameOf(form, quality, shift + 1), keyNameOf(form, quality, shift - 1), keyNameOf(form, quality === "major" ? "minor" : "major", shift), keyNameOf(form === "C" ? "A" : "C", quality, shift)];
  const { choices, correct } = buildChoices(answer, wrong.filter((w) => w !== answer), rng);
  return {
    type: "name", instrument: "keyboard", form, quality, shift, eyebrow: `${fromName(form, quality)} sube ${shift} ${shift === 1 ? "semitono" : "semitonos"}`, big: "?", ask: "¿Qué acorde es?", choices, correct, answer, choiceKind: "chord",
    from: keyChordOf(form, quality, 0), keys: keyChordOf(form, quality, shift),
    explain: `Si todas las teclas de ${fromName(form, quality)} suben ${shift}, la raíz pasa de ${nameAt(KEY_FORMS[form].rootPc)} a ${nameAt(KEY_FORMS[form].rootPc + shift)}: el acorde sigue siendo${minorWord(quality) || " mayor"} y se llama ${answer}.`,
  };
}

export function keyFretQuestion(rng) {
  const form = pick(["C", "A"], rng);
  const quality = pick(["major", "minor"], rng);
  const shift = pick(SHIFTS, rng);
  const answer = String(shift);
  const { choices, correct } = buildChoices(answer, [shift + 1, shift - 1, shift + 2, shift - 2].filter((n) => n >= 1 && n <= 9).map(String), rng);
  return {
    type: "fret", instrument: "keyboard", form, quality, shift, eyebrow: `Desde ${fromName(form, quality)}`, big: keyNameOf(form, quality, shift), bigKind: "chord", ask: "¿Cuántos semitonos subes?", choices, correct, answer, choiceKind: "number",
    from: keyChordOf(form, quality, 0), keys: keyChordOf(form, quality, shift),
    explain: `De ${nameAt(KEY_FORMS[form].rootPc)} a ${nameAt(KEY_FORMS[form].rootPc + shift)} hay ${shift} ${shift === 1 ? "semitono" : "semitonos"}: todas las teclas suben lo mismo.`,
  };
}

export function keyChangeQuestion(rng) {
  const form = pick(["C", "A"], rng);
  const shift = pick([0, ...SHIFTS], rng);
  const root = nameAt(KEY_FORMS[form].rootPc + shift);
  const [r, third, fifth] = ["1P", "3M", "5P"].map((i) => Note.transpose(root, i));
  const answer = third;
  const { choices, correct } = buildChoices(answer, [r, fifth, Note.transpose(root, "4P")].filter((x) => x !== answer), rng);
  return {
    type: "change", instrument: "keyboard", form, shift, eyebrow: "De mayor a menor", big: root, bigKind: "chord", ask: "La 3ª baja medio tono. ¿Qué tecla cambia?", choices, correct, answer, choiceKind: "note",
    keys: keyChordOf(form, "major", shift), keysAnswered: keyChordOf(form, "minor", shift),
    explain: `En ${root} (${r} – ${third} – ${fifth}) la 3ª es ${third}: baja medio tono a ${Note.transpose(root, "3m")} y queda ${root}m.`,
  };
}

/** Una pregunta al azar, para el instrumento elegido (guitarra si no se indica). */
export function makeQuestion(rng = Math.random, instrument = "guitar") {
  const r = rng();
  if (instrument === "bass") return r < 0.45 ? bassNameQuestion(rng) : r < 0.8 ? bassFretQuestion(rng) : bassChangeQuestion(rng);
  if (instrument === "keyboard") return r < 0.45 ? keyNameQuestion(rng) : r < 0.8 ? keyFretQuestion(rng) : keyChangeQuestion(rng);
  if (r < 0.45) return nameQuestion(rng);
  if (r < 0.8) return fretQuestion(rng);
  return changeQuestion(rng);
}
