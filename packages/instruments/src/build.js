// «Arma el acorde» tocando sus notas (O50): una pregunta de juego para cualquier acorde de 3 a 6 notas en tu instrumento. Cada
// toque suena y queda marcado; una nota que no es del acorde cierra la pregunta. Vale una nota en cualquier octava y en
// cualquier lugar del tramo. Con `first`, la primera nota tocada debe ser esa (el bajo de un acorde con bajo). La usan las
// lecciones de séptimas, maj7 y 6, acordes con bajo y tensiones; «Acordes de quinta» tiene su propia forma (O44).
import { el, pretty } from "@saul-music/lo-kit";
import { drawInstrument, focusPlace } from "./figure.js";
import { IN_YOUR, placeSuffix } from "./tap.js";
import { chroma, DEFAULT_KEYS, keysOf, noteName, pitchClass, positionsOf, spellingOf, TUNINGS } from "./theory.js";

export const BUILD_FRETS = { guitar: [0, 9], bass: [0, 7] };
export const BUILD_KEYS = [48, 71];

const ASK = { guitar: "Toca todas sus notas", keyboard: "Toca todas sus notas", bass: "Toca todas sus notas" };

/**
 * Juzga un toque: "right" (nota del acorde que faltaba), "again" (esa nota ya está), "first" (se tocó otra antes que el bajo
 * pedido), "optional" (es del acorde pero se puede omitir) o "wrong" (no es del acorde).
 * @param {{ notes: string[], first?: string, optional?: { note: string, degree: string }[] }} t
 * @param {object[]} done  los toques correctos hasta ahora
 * @param {{ midi: number }} place
 */
export function judgeNotes(t, done, place) {
  const pc = chroma(place.midi);
  const need = t.notes.map(pitchClass);
  if (!need.includes(pc)) return optionalOf(t, place.midi) ? "optional" : "wrong";
  if (done.some((p) => chroma(p.midi) === pc)) return "again";
  if (t.first && !done.length && pc !== pitchClass(t.first)) return "first";
  return "right";
}

/** La nota omitible del acorde que suena en ese MIDI, si la hay. */
export const optionalOf = (t, midi) => (t.optional ?? []).find((o) => pitchClass(o.note) === chroma(midi));

/** Las notas que aún faltan, en el orden del acorde. */
export const missingNotes = (t, done) => t.notes.filter((n) => !done.some((p) => chroma(p.midi) === pitchClass(n)));

/** El primer lugar del tramo donde suena esa nota (para mostrar lo que faltó). */
export function placeOf(instrument, note, { frets, keys } = {}) {
  if (instrument === "keyboard") return { midi: keysOf([note], keys ?? BUILD_KEYS)[0] };
  return positionsOf([note], TUNINGS[instrument], frets ?? BUILD_FRETS[instrument]).sort((a, b) => a.fret - b.fret || b.string - a.string)[0];
}

/**
 * La pregunta «Arma el acorde», lista para `mountChoiceQuiz` (sin `visual`: el instrumento va en `answerOn`).
 * @param {object} t
 * @param {"guitar"|"keyboard"|"bass"} t.instrument
 * @param {string} t.name  nombre del acorde, como se escribe («G7»)
 * @param {string[]} t.notes  sus notas escritas como las pide la lección, de la raíz hacia arriba
 * @param {string[]} [t.degrees]  cómo se llama cada nota («raíz», «3ª», «7ª»), para la pista «Falta la 7ª»
 * @param {string} [t.eyebrow]  título de la pregunta si no es un acorde («Arma la escala»); con `ask`, `bigKind`, `recapVerb`, `replayLabel` y `doneLabel`
 * @param {string} [t.first]  la nota que debe tocarse primero (el bajo)
 * @param {{ note: string, degree: string }[]} [t.optional]  notas del acorde que no se piden («5ª»): al tocarlas, se avisa que se pueden omitir
 * @param {number[]} t.midis  lo que suena al oír el acorde
 * @param {string} t.explain  el comentario al terminar
 * @param {object} [sampler]
 */
export function buildNotesQuiz(t, sampler) {
  const spell = spellingOf([...t.notes, ...(t.optional ?? []).map((o) => o.note)]);
  const isKeys = t.instrument === "keyboard";
  const frets = BUILD_FRETS[t.instrument];
  const mark = (name) => (isKeys ? name : pretty(name));
  const taps = [];
  let miss = null;
  const degreeOf = (n) => t.degrees?.[t.notes.indexOf(n)];
  const firstHint = t.first ? `Empieza por el bajo: ${pretty(t.first)}.` : `Son ${t.notes.length} notas, en cualquier octava.`;
  let say = firstHint;
  const play = (s, delay = 0) => {
    if (!s) return;
    if (t.instrument === "bass") s.sequence(t.midis, { delay, gap: 0.4 });
    else {
      s.chord(t.midis, { delay, strum: t.instrument === "guitar" ? 0.045 : 0 });
      s.sequence(t.midis, { delay: delay + 1.6, gap: 0.4 });
    }
  };
  return {
    kind: "arm",
    eyebrow: t.eyebrow ?? "Arma el acorde",
    big: t.name,
    bigKind: t.bigKind ?? "chord",
    ask: t.ask ?? ASK[t.instrument],
    explain: t.explain,
    recap: `${t.recapVerb ?? "Arma"} ${t.name}. ${t.explain}`,
    replay: { label: t.replayLabel ?? "▶ Oír el acorde", play: (s) => play(s) },
    onAnswer: (s, ok) => play(s, ok ? 0.6 : 0.3),
    answerOn: ({ answer, answered }) => {
      const box = el("div", { class: "lo-build" });
      let viaKeys = false;
      box.addEventListener("keydown", () => { viaKeys = true; }, true);
      box.addEventListener("pointerdown", () => { viaKeys = false; }, true);
      const draw = (focus) => {
        const marks = taps.map((p) => ({ ...p, kind: "answer", label: mark(spell(p.midi)) }));
        if (answered) {
          for (const n of missingNotes(t, taps)) { const p = placeOf(t.instrument, n, { frets }); if (p) marks.push({ ...p, kind: "answer", label: mark(n) }); }
          if (miss) marks.push({ ...miss, kind: "miss", label: mark(spell(miss.midi)) });
        }
        const node = drawInstrument({
          instrument: t.instrument, frets, keys: BUILD_KEYS, marks, label: `${IN_YOUR[t.instrument]}: ${(t.recapVerb ?? "arma").toLowerCase()} ${t.name}`,
          onPick: answered ? undefined : (place) => pick(place),
        });
        box.replaceChildren(isKeys ? node : el("div", { class: "lo-ins-tap" }, node), answered ? "" : el("p", { class: "lo-build__say", "aria-live": "polite" }, say));
        if (focus && viaKeys) focusPlace(box, focus, { keys: BUILD_KEYS });
      };
      const pick = (place) => {
        sampler?.play(place.midi);
        const verdict = judgeNotes(t, taps, place);
        const n = spell(place.midi);
        if (verdict === "again") return;
        if (verdict === "optional") { say = `${pretty(n)} es la ${optionalOf(t, place.midi).degree}: se puede omitir.`; return draw(place); }
        if (verdict === "first") { say = `Esa es ${pretty(n)}, del acorde, pero el bajo va primero: ${pretty(t.first)}.`; return draw(place); }
        if (verdict === "wrong") {
          miss = place;
          return answer(false, { text: `Esa es ${pretty(n)}${placeSuffix(place)}. ${t.name} es ${t.notes.join(" – ")}: no lleva esa nota.` });
        }
        taps.push(place);
        const left = missingNotes(t, taps);
        if (!left.length) return answer(true, { text: `¡${t.name} ${t.doneLabel ?? "armado"}! ${t.explain}` });
        const next = degreeOf(left[0]);
        say = `${pretty(n)}. Faltan ${left.length}${next ? `: la siguiente es la ${next}` : ""}.`;
        return draw(place);
      };
      draw();
      return box;
    },
  };
}

export { DEFAULT_KEYS, noteName };
