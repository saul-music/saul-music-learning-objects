// Qué nota hay en cada lugar del instrumento (O35). Sin DOM ni audio.
// Cuerdas numeradas como se dicen: la 1ª es la más aguda. Notas en número MIDI (C4 = 60) y en clave americana.
import { BASS_TUNING } from "@saul-music/lo-kit";

/** Guitarra en afinación estándar: E2 A2 D3 G3 B3 E4 (de la 6ª a la 1ª). */
export const GUITAR_TUNING = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
export { BASS_TUNING };
/** Las cuerdas de cada instrumento de cuerdas. */
export const TUNINGS = { guitar: GUITAR_TUNING, bass: BASS_TUNING };

/** Tramos por defecto: los primeros trastes y la octava del C central. */
export const DEFAULT_FRETS = [0, 4];
export const DEFAULT_KEYS = [60, 71];

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC = { "": 0, "#": 1, "##": 2, b: -1, bb: -2 };

export const chroma = (midi) => ((midi % 12) + 12) % 12;

/** Clase de altura (0 a 11) de un nombre de nota: «C» → 0, «Bb» → 10, «E#» → 5. */
export function pitchClass(name) {
  const m = /^([A-G])(##|#|bb|b)?$/.exec(name);
  if (!m) throw new Error(`Nota no válida: ${name}`);
  return (((LETTER_PC[m[1]] + ACC[m[2] ?? ""]) % 12) + 12) % 12;
}

/** Nombre de un MIDI con sostenidos: 61 → «C#». */
export const noteName = (midi) => SHARPS[chroma(midi)];

/** ¿El MIDI es esa nota, en cualquier octava? */
export const isNote = (name, midi) => pitchClass(name) === chroma(midi);

/**
 * Cómo se escribe cada sonido en una figura: como lo pidió la lección (Bb sigue siendo Bb, no A#) y, si no se pidió, con
 * sostenido. Devuelve `midi => nombre`.
 */
export function spellingOf(names = []) {
  const byChroma = new Map();
  for (const n of names) if (n && !byChroma.has(pitchClass(n))) byChroma.set(pitchClass(n), n);
  return (midi) => byChroma.get(chroma(midi)) ?? noteName(midi);
}

/** Las cuerdas, de la 1ª (aguda) a la más grave. */
export const stringsOf = (tuning) => Object.keys(tuning).map(Number).sort((a, b) => a - b);

export const midiAt = (tuning, string, fret) => tuning[string] + fret;

/** Todos los lugares del tramo de trastes: { string, fret, midi }, cuerda por cuerda. */
export function positionsIn(tuning, [from, to]) {
  const out = [];
  for (const string of stringsOf(tuning)) for (let fret = from; fret <= to; fret++) out.push({ string, fret, midi: midiAt(tuning, string, fret) });
  return out;
}

/** Los lugares del tramo donde suena alguna de esas notas. */
export function positionsOf(names, tuning, frets) {
  const pcs = new Set(names.map(pitchClass));
  return positionsIn(tuning, frets).filter((p) => pcs.has(chroma(p.midi)));
}

/** Las teclas del tramo (MIDI, incluidos los extremos). */
export const keysIn = ([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Las teclas del tramo donde suena alguna de esas notas. */
export function keysOf(names, keys) {
  const pcs = new Set(names.map(pitchClass));
  return keysIn(keys).filter((m) => pcs.has(chroma(m)));
}

/** ¿Una nota se encuentra en el tramo de ese instrumento? (Para validar las figuras de una lección.) */
export function reachable(name, instrument, { frets = DEFAULT_FRETS, keys = DEFAULT_KEYS } = {}) {
  if (instrument === "keyboard") return keysOf([name], keys).length > 0;
  return positionsOf([name], TUNINGS[instrument] ?? GUITAR_TUNING, frets).length > 0;
}

/** Un tramo de trastes válido: enteros, de 0 a 12, con al menos dos trastes. */
export const validFrets = (f) => Array.isArray(f) && f.length === 2 && Number.isInteger(f[0]) && Number.isInteger(f[1]) && f[0] >= 0 && f[1] <= 12 && f[1] > f[0];

/** Un tramo de teclado válido: empieza y termina en tecla blanca (así lo dibuja el teclado), de C2 a C6. */
export function validKeys(k) {
  const white = (m) => [0, 2, 4, 5, 7, 9, 11].includes(chroma(m));
  return Array.isArray(k) && k.length === 2 && Number.isInteger(k[0]) && Number.isInteger(k[1]) && k[0] >= 36 && k[1] <= 84 && k[1] > k[0] && white(k[0]) && white(k[1]);
}
