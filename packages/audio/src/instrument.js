// El sonido de cada instrumento (O30): un objeto con la misma forma que un sampler (play, chord, sequence, preload…),
// para que los juegos no sepan con qué suenan. Muestras FluidR3_GM (CC BY 3.0), las de cada instrumento en su carpeta.
//
// - Guitarra: guitarra de nailon (las mismas de acordia_render).
// - Teclado: piano; los acordes casi juntos (un piano no rasguea).
// - Bajo: bajo eléctrico en las notas sueltas y los arpegios. Un acorde entero en el registro del bajo suena turbio, así
//   que los acordes suenan con la guitarra y el bajo toca la raíz abajo, como el reproductor del sitio.
import { createSampler, GUITAR_NYLON_NOTES } from "./sampler.js";

const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** Piano de C2 a C6 (todas las notas). */
export const PIANO_NOTES = range(36, 84);
/** Bajo eléctrico de E1 a C5: también las notas agudas de los juegos neutros suenan con su muestra. */
export const BASS_NOTES = range(28, 72);
export const SOUND_FOLDERS = { guitar: "guitar-nylon", keyboard: "piano", bass: "bass-electric" };

const BASS_LOW = 28; // E1
/** La raíz de un acorde en el registro del bajo: la nota más grave, bajada por octavas hasta E1–Eb2. */
export function bassRoot(midis) {
  let root = Math.min(...midis);
  while (root - 12 >= BASS_LOW) root -= 12;
  while (root < BASS_LOW) root += 12;
  return root;
}

const BASS_TOP = 55; // G3: la 1ª cuerda en el traste 12, lo más agudo que pide un juego en el bajo

/**
 * Notas escritas para guitarra o teclado (alrededor de C4) bajadas por octavas para que suenen en el registro del bajo.
 * Se baja todo el grupo lo mismo, así que los intervalos no cambian; lo que ya está en el registro del bajo queda igual.
 */
export function fitBass(midis) {
  let k = Math.max(0, Math.ceil((Math.max(...midis) - BASS_TOP) / 12));
  while (k > 0 && Math.min(...midis) - 12 * k < BASS_LOW) k -= 1;
  return midis.map((m) => m - 12 * k);
}

/** El avance de la descarga de varios samplers, sumado. */
function sumProgress(samplers) {
  return samplers.map((s) => s.progress()).reduce((a, p) => ({ loaded: a.loaded + p.loaded, total: a.total + p.total }), { loaded: 0, total: 0 });
}

/** Une los avisos de «sonando» de varios samplers en uno solo, sin repetir el mismo valor. */
function joinSounding(samplers, fn) {
  // Parte del estado real: un juego que se abre mientras algo suena tiene que enterarse cuando termine.
  const state = samplers.map((s) => s.isSounding());
  let last = state.some(Boolean);
  const offs = samplers.map((s, i) => s.onSounding((on) => {
    state[i] = on;
    const now = state.some(Boolean);
    if (now !== last) {
      last = now;
      fn(now);
    }
  }));
  return () => offs.forEach((off) => off());
}

/**
 * @param {"guitar"|"keyboard"|"bass"} instrument
 * @param {{ baseUrl: string, factory?: typeof createSampler }} o  baseUrl: la carpeta `samples` (sin barra final)
 */
export function createInstrumentSound(instrument, { baseUrl, factory = createSampler }) {
  const make = (key, notes) => factory({ baseUrl: `${baseUrl}/${SOUND_FOLDERS[key]}`, notes });
  if (instrument === "keyboard") {
    const piano = make("keyboard", PIANO_NOTES);
    return { ...piano, chord: (midis, o = {}) => piano.chord(midis, { ...o, strum: Math.min(o.strum ?? 0.035, 0.012) }) };
  }
  if (instrument !== "bass") return make("guitar", GUITAR_NYLON_NOTES);
  const bass = make("bass", BASS_NOTES);
  const guitar = make("guitar", GUITAR_NYLON_NOTES);
  const both = [bass, guitar];
  return {
    prefetch: () => Promise.all(both.map((s) => s.prefetch())),
    preload: () => Promise.all(both.map((s) => s.preload())),
    progress: () => sumProgress(both),
    onProgress(fn) {
      const offs = both.map((s) => s.onProgress(() => fn(sumProgress(both))));
      return () => offs.forEach((off) => off());
    },
    isReady: () => both.every((s) => s.isReady()),
    play: (midi, o) => bass.play(fitBass([midi])[0], o),
    sequence: (midis, o) => bass.sequence(fitBass(midis), o),
    // La guitarra y la raíz del bajo se piden en el mismo instante: parten juntas (O34).
    chord: (midis, o = {}) => Promise.all([
      guitar.chord(midis, o),
      bass.play(bassRoot(midis), { delay: o.delay ?? 0, duration: o.duration ?? 2.4, gain: 0.85, sustain: o.sustain }),
    ]).then(([t]) => t),
    click: (o) => bass.click(o),
    isSounding: () => bass.isSounding() || guitar.isSounding(),
    onSounding: (fn) => joinSounding([bass, guitar], fn),
    now: () => bass.now(),
  };
}
