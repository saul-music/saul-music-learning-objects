// @saul-music/instruments (O35): el instrumento dibujado y tocable, para las diapositivas y los juegos.
export * from "./theory.js";
export { drawFretboard, geometry, MAX_FRET, ordinal, stringCount } from "./fretboard.js";
export { drawInstrument, focusPlace, instrumentFigure, placeName } from "./figure.js";
export { IN_YOUR, placeSuffix, tapAnswer } from "./tap.js";
export { BUILD_FRETS, BUILD_KEYS, buildNotesQuiz, judgeNotes, missingNotes, optionalOf, placeOf } from "./build.js";
