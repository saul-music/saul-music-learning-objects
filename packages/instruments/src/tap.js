// Una pregunta de juego que se responde tocando el instrumento (O37, O38): el `answerOn` del cuestionario de lo-kit. La usan
// «Do es C» (toca la nota), «Ladrillos de la armonía» (toca medio tono arriba de…) y «Enarmonía» (toca Eb).
import { el, pretty } from "@saul-music/lo-kit";
import { drawInstrument, placeName } from "./figure.js";
import { noteName } from "./theory.js";

/** «En tu guitarra», «En tu teclado», «En tu bajo»: el encabezado de las preguntas que se tocan. */
export const IN_YOUR = { guitar: "En tu guitarra", keyboard: "En tu teclado", bass: "En tu bajo" };

/** Dónde se tocó, para el mensaje: « (5ª cuerda, traste 3)» en el mástil; nada en el teclado. */
export const placeSuffix = (place) => (place?.string ? ` (${placeName(place)})` : "");

const key = (p) => (p.string ? `${p.string}:${p.fret}` : `k${p.midi}`);

/**
 * El instrumento listo para responder: cuenta el primer toque, lo hace sonar y, al responder, marca todos los lugares
 * correctos y, si fue un error, lo tocado con su nombre. Devuelve la función que el cuestionario llama en cada dibujo.
 * @param {object} o
 * @param {"guitar"|"keyboard"|"bass"} o.instrument
 * @param {[number, number]} [o.frets]  tramo de trastes en guitarra y bajo
 * @param {[number, number]} [o.keys]  tramo del teclado (MIDI)
 * @param {(place: object) => boolean} o.isRight  si el lugar tocado es la respuesta
 * @param {object[]} o.answers  los lugares correctos ({ string, fret, midi } o { midi }), que se marcan al responder
 * @param {string} o.answerLabel  el nombre que llevan esos lugares
 * @param {object[]} [o.given]  marcas que se ven desde el principio (la nota de partida), con su `kind` y `label`
 * @param {(midi: number) => void} [o.play]  hace sonar lo que se toca
 * @param {(ok: boolean, place: object) => string} o.say  el mensaje del resultado
 * @param {string} o.label  nombre accesible del instrumento
 * @param {string} [o.boardClass]  clase del contenedor del mástil (el teclado va sin contenedor)
 * @returns {({ answer, answered }: { answer: Function, answered: boolean }) => Element}
 */
export function tapAnswer({ instrument, frets, keys, isRight, answers, answerLabel, given = [], play, say, label, boardClass = "lo-ins-tap" }) {
  const isKeys = instrument === "keyboard";
  // En el mástil la marca lleva ♯ y ♭ reales, como en la lección; el teclado ya los pone solo.
  const mark = (name) => (isKeys ? name : pretty(name));
  let touched = null;
  return ({ answer, answered }) => {
    const marks = new Map(given.map((m) => [key(m), m]));
    if (answered) {
      for (const p of answers) marks.set(key(p), { ...p, kind: "answer", label: mark(answerLabel) });
      if (touched && !isRight(touched)) marks.set(key(touched), { ...touched, kind: "miss", label: mark(noteName(touched.midi)) });
    }
    const node = drawInstrument({
      instrument, frets, keys, marks: [...marks.values()], label,
      onPick: answered ? undefined : (place) => {
        touched = place;
        play?.(place.midi);
        const ok = isRight(place);
        answer(ok, { text: say(ok, place) });
      },
    });
    return isKeys ? node : el("div", { class: boardClass }, node);
  };
}
