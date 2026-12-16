// El instrumento de la persona en una diapositiva, para tocarlo (O35). Dos modos:
// - «explore»: las notas pedidas van marcadas; tocar cualquier lugar lo hace sonar y dice su nombre.
// - «try» («Escúchala» en Aprende): se pide una nota, sin marcas ni puntaje. Acierto en verde, error con el nombre de lo
//   tocado y otra oportunidad; «Ver la respuesta» marca dónde está. Puede llevar una nota de partida marcada (`given`) y su
//   propia consigna (`prompt`: «Toca medio tono arriba de E»), que no nombra la nota pedida (O38).
// Cada sonido se escribe como lo pide la lección (Bb sigue siendo Bb); lo que no pidió, con sostenido.
// Se escribe con notas, no con posiciones: la misma figura sirve en guitarra, bajo y teclado.
import { drawKeyboard, el, pretty, spoken } from "@saul-music/lo-kit";
import { drawFretboard, ordinal } from "./fretboard.js";
import { DEFAULT_FRETS, DEFAULT_KEYS, GUITAR_TUNING, isNote, keysIn, keysOf, positionsIn, positionsOf, spellingOf, TUNINGS } from "./theory.js";

const WIDE_UNTIL = 6; // trastes: hasta este tramo el mástil va horizontal también en celular
const NARROW = 600; // px: bajo este ancho de ventana, un tramo largo va vertical

const said = (name) => `${pretty(name)} · se dice ${spoken(name)}`;
/** Dónde está un lugar del mástil: «5ª cuerda, traste 3», «6ª cuerda, al aire». */
export const placeName = (p) => `${ordinal(p.string)} cuerda, ${p.fret === 0 ? "al aire" : `traste ${p.fret}`}`;
const where = placeName;
const same = (a, b) => a && b && a.string === b.string && a.fret === b.fret;

const keyPlace = (keys) => (m) => `Tecla ${m - keys[0] + 1} de ${keys[1] - keys[0] + 1}`;

/**
 * El instrumento elegido, dibujado y listo para tocar (lo usan la figura de las diapositivas y los juegos, O37): el mástil de
 * guitarra o bajo con su tramo de trastes, o el teclado. Con `onPick`, todos sus lugares se tocan; sin él, es solo un dibujo.
 * @param {object} o
 * @param {"guitar"|"keyboard"|"bass"} [o.instrument]
 * @param {[number, number]} [o.frets]  tramo de trastes en guitarra y bajo
 * @param {[number, number]} [o.keys]  tramo del teclado (MIDI)
 * @param {object[]} [o.marks]  en el mástil { kind, string, fret, label }; en el teclado { kind, midi, label }
 * @param {(place: { midi: number, string?: number, fret?: number }) => void} [o.onPick]
 * @param {{ string?: number, fret?: number }} [o.focus]  el lugar que entra primero en el orden de tabulación (mástil)
 * @param {(midi: number) => string} [o.keyLabel]  nombre accesible de cada tecla (por omisión, su lugar: «Tecla 3 de 12»)
 * @param {number} [o.highlight]  la cuerda destacada en el mástil («toca G en la 4ª cuerda», O39)
 * @param {[number, number]} [o.zone]  el tramo destacado del teclado (MIDI; «en la 2ª octava», O39)
 * @param {string} [o.label]  nombre accesible del instrumento
 * @param {() => number} [o.width]  ancho de la ventana (un tramo largo va vertical en celular)
 * @param {{fret: number, from: number, to: number}[]} [o.barres]  cejillas en el mástil (O43)
 * @returns {SVGElement}
 */
export function drawInstrument({ instrument = "guitar", frets = DEFAULT_FRETS, keys = DEFAULT_KEYS, marks = [], onPick, focus, keyLabel, label, highlight, zone, width = () => globalThis.innerWidth ?? 1024, barres = [] } = {}) {
  if (instrument === "keyboard") {
    return drawKeyboard({
      from: keys[0], to: keys[1], marks, zone, targets: onPick ? keysIn(keys) : [], onPick: onPick && ((midi) => onPick({ midi })),
      keyLabel: keyLabel ?? keyPlace(keys), label: label ?? "Teclado: toca una tecla",
    });
  }
  const tuning = TUNINGS[instrument] ?? GUITAR_TUNING;
  const v = frets[1] - frets[0] > WIDE_UNTIL && width() < NARROW;
  return drawFretboard({
    orientation: v ? "vertical" : "horizontal", tuning, frets, marks, highlight, barres,
    targets: onPick ? positionsIn(tuning, frets) : [], onPick, roving: true, focus: focus?.string ? focus : undefined,
    targetLabel: where,
    label: label ?? `Mástil ${instrument === "bass" ? "del bajo" : "de la guitarra"}, trastes ${frets[0]} a ${frets[1]}`,
  });
}

/** Devuelve el foco al lugar tocado después de redibujar (en el teclado, por el nombre accesible de la tecla). */
export function focusPlace(node, place, { keys = DEFAULT_KEYS, keyLabel } = {}) {
  const name = (keyLabel ?? keyPlace(keys))(place.midi);
  const target = place.string
    ? node.querySelector(`[data-string="${place.string}"][data-fret="${place.fret}"]`)
    : [...node.querySelectorAll("[role=button]")].find((k) => k.getAttribute("aria-label") === name);
  target?.focus();
}

/**
 * @param {object} o
 * @param {"guitar"|"keyboard"|"bass"} [o.instrument]
 * @param {"explore"|"try"} [o.mode]
 * @param {string[]} [o.notes]  notas marcadas (explore), en clave americana
 * @param {string} [o.ask]  la nota que se pide (try)
 * @param {string[]} [o.given]  notas de partida, marcadas desde el principio (try)
 * @param {string} [o.prompt]  la consigna (try); por omisión, «Busca C (se dice Do).»
 * @param {[number, number]} [o.frets]  tramo de trastes en guitarra y bajo
 * @param {number[]} [o.onStrings]  en guitarra y bajo, las marcas (`notes`, `given`) solo en estas cuerdas: «la 6ª cuerda» (O39);
 *   si es una sola, además se destaca
 * @param {number[]} [o.atFrets]  en guitarra y bajo, las marcas solo en estos trastes: «las cuerdas al aire» es `[0]` (O39)
 * @param {[number, number][]} [o.places]  en guitarra y bajo, las marcas solo en estos lugares, `[cuerda, traste]`: una escalera
 *   en una sola posición (O41)
 * @param {[number, number]} [o.keys]  tramo del teclado (MIDI; tecla blanca en los extremos)
 * @param {(midi: number) => void} [o.play]  hace sonar una nota con el instrumento
 * @param {() => number} [o.width]  ancho de la ventana (para elegir la orientación del mástil)
 * @returns {HTMLElement}
 */
export function instrumentFigure({ instrument = "guitar", mode = "explore", notes = [], ask, given = [], prompt, frets = DEFAULT_FRETS, onStrings, atFrets, places, keys = DEFAULT_KEYS, play = () => {}, width = () => globalThis.innerWidth ?? 1024 } = {}) {
  const isKeys = instrument === "keyboard";
  const tuning = TUNINGS[instrument] ?? GUITAR_TUNING;
  // Las marcas pedidas, acotadas a unas cuerdas o unos trastes (la respuesta de «try» sigue marcándose en todo el tramo).
  const kept = (p) => (!onStrings || onStrings.includes(p.string)) && (!atFrets || atFrets.includes(p.fret))
    && (!places || places.some(([string, fret]) => string === p.string && fret === p.fret));
  const trying = mode === "try";
  const noteName = spellingOf(trying ? [ask, ...given] : notes);
  // Con consigna propia, el error la repite en vez de nombrar la nota pedida.
  const again = prompt ?? `Busca ${pretty(ask)}.`;
  const say = el("p", { class: "lo-ins__say", "aria-live": "polite" },
    trying ? (prompt ?? `Busca ${pretty(ask)} (se dice ${spoken(ask)}).`) : `Toca ${isKeys ? "cualquier tecla" : "cualquier traste"} para oírlo y ver su nombre.`);
  const stage = el("div", { class: "lo-ins__board" });
  const reveal = trying ? el("button", { class: "lo-btn lo-btn--ghost lo-btn--sm lo-ins__reveal", type: "button", onclick: showAnswer }, "Ver la respuesta") : "";
  const span = isKeys ? keys : frets;
  const root = el("figure", { class: `lo-ins lo-ins--${instrument} lo-ins--${mode}`, style: `--span:${span[1] - span[0] + 1}` }, stage, el("div", { class: "lo-ins__foot" }, say, reveal));

  // El foco vuelve al lugar tocado solo si se tocó con el teclado; con el dedo o el mouse, no (no hay anillo que mostrar).
  let viaKeys = false;
  stage.addEventListener("keydown", () => { viaKeys = true; }, true);
  stage.addEventListener("pointerdown", () => { viaKeys = false; }, true);
  let touched = null; // el último lugar tocado: { string, fret, midi } o { midi } en el teclado
  let missed = false; // el último toque de «try» fue un error
  let solved = false;

  /** Las marcas según el estado. Los nombres van con ♯/♭ reales. */
  function marks() {
    if (isKeys) {
      const out = new Map();
      if (!trying) for (const m of keysOf(notes, keys)) out.set(m, { midi: m, kind: "source", label: noteName(m) });
      if (trying) for (const m of keysOf(given, keys)) out.set(m, { midi: m, kind: "source", label: noteName(m) });
      if (trying && solved) for (const m of keysOf([ask], keys)) out.set(m, { midi: m, kind: "answer", label: ask });
      // Lo tocado se marca con su nombre; si ya estaba marcado, queda como estaba.
      if (touched && !out.has(touched.midi)) out.set(touched.midi, { midi: touched.midi, kind: trying && !solved && missed ? "miss" : "hint", label: noteName(touched.midi) });
      return [...out.values()];
    }
    const out = [];
    if (!trying) for (const p of positionsOf(notes, tuning, frets).filter(kept)) out.push({ kind: same(p, touched) ? "touch" : "note", string: p.string, fret: p.fret, label: pretty(noteName(p.midi)) });
    if (trying) for (const p of positionsOf(given, tuning, frets).filter(kept)) out.push({ kind: "source", string: p.string, fret: p.fret, label: pretty(noteName(p.midi)) });
    if (trying && solved) for (const p of positionsOf([ask], tuning, frets)) out.push({ kind: "answer", string: p.string, fret: p.fret, label: pretty(ask) });
    if (touched && !out.some((m) => same(m, touched))) {
      out.push({ kind: trying && !solved && missed ? "miss" : "touch", string: touched.string, fret: touched.fret, label: pretty(noteName(touched.midi)) });
    }
    return out;
  }

  // En «try» la tecla no dice su nombre (sería la respuesta): dice su lugar.
  const keyLabel = trying ? keyPlace(keys) : (m) => `Tecla ${spoken(noteName(m))}, ${m - keys[0] + 1} de ${keys[1] - keys[0] + 1}`;

  function draw(focusAfter = false) {
    const node = drawInstrument({
      instrument, frets, keys, marks: marks(), onPick: tap, focus: touched, width, keyLabel,
      // Una sola cuerda pedida («la 6ª cuerda») se destaca como en el juego.
      highlight: onStrings?.length === 1 ? onStrings[0] : undefined,
      label: isKeys
        ? (trying ? "Teclado: toca la nota que se pide" : "Teclado: toca una tecla para oírla")
        : `Mástil ${instrument === "bass" ? "del bajo" : "de la guitarra"}, trastes ${frets[0]} a ${frets[1]}: ${trying ? "toca la nota que se pide" : "toca un traste para oírlo"}`,
    });
    stage.replaceChildren(node);
    if (focusAfter && touched) focusPlace(node, touched, { keys, keyLabel });
  }

  function tap(pos) {
    const fromKeys = viaKeys && stage.contains(document.activeElement);
    touched = pos;
    play(pos.midi);
    const name = noteName(pos.midi);
    const place = isKeys ? "" : ` (${where(pos)})`;
    if (trying && !solved) {
      if (isNote(ask, pos.midi)) {
        solved = true;
        missed = false;
        const count = isKeys ? keysOf([ask], keys).length : positionsOf([ask], tuning, frets).length;
        say.textContent = `¡Eso es ${pretty(ask)}! Se dice ${spoken(ask)}.${count > 1 ? ` En este tramo está en ${count} lugares: ahora los ves todos.` : ""}`;
        root.classList.add("is-solved");
        if (reveal) reveal.disabled = true;
      } else {
        missed = true;
        say.textContent = `Esa es ${said(name)}${place}. ${again}`;
      }
    } else {
      say.textContent = `${said(name)}${place}.`;
    }
    draw(fromKeys);
  }

  function showAnswer() {
    solved = true;
    missed = false;
    touched = null;
    say.textContent = `${pretty(ask)} (se dice ${spoken(ask)}) está ${isKeys ? "en la tecla marcada" : "en los lugares marcados"}. Tócala para oírla.`;
    root.classList.add("is-solved");
    reveal.disabled = true;
    draw();
  }

  draw();
  return root;
}
