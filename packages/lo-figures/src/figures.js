// Las figuras de una diapositiva, para el instrumento elegido. Todo texto entra al DOM con nodos de texto (`el`/`rich`), nunca con innerHTML.
import { drawChordBox, shapeMidis } from "@saul-music/lo-chord-shapes";
import { bassArpeggio, chordLabel, closeVoicing, drawBassBox, drawKeyboard, el, LETTERS, noteLabel, rich, spoken, svg } from "@saul-music/lo-kit";
import { instrumentFigure } from "@saul-music/instruments";
import { barsFigure } from "./bars.js";
import { songFigure } from "./song.js";

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const isWhite = (m) => WHITE.includes(((m % 12) + 12) % 12);
/** Teclado justo para unas notas: de la tecla blanca anterior a la más grave a la blanca siguiente a la más aguda. */
function keysFor(midis) {
  let from = Math.min(...midis) - 1;
  let to = Math.max(...midis) + 1;
  while (!isWhite(from)) from -= 1;
  while (!isWhite(to)) to += 1;
  return { from, to };
}

/** Un diagrama de guitarra pasado al teclado (posición cerrada) o al bajo (arpegio; a una tríada se le suma la octava). */
export function convertChord(it, instrument) {
  const midis = closeVoicing(shapeMidis(it.shape));
  const alt = typeof it.alt === "string" ? it.alt : it.alt?.[instrument];
  const note = alt ?? it.note;
  if (instrument === "keyboard") return { name: it.name, midis, note };
  return { name: it.name, dots: bassArpeggio(midis.length === 3 ? [...midis, midis[0] + 12] : midis), note };
}

const caption = (it) => el("figcaption", {}, el("b", {}, chordLabel(it.name)), it.note ? el("small", {}, rich(it.note)) : "");

/**
 * Dibuja la figura de una diapositiva para un instrumento (ver lessons/basico.js y lessons/intermedio.js).
 * `ctx` trae el sonido para las figuras que se tocan (C87): `play(midi)` y lo que piden «En un tema» y la progresión (song.js).
 */
export function figureNode(figure, instrument = "guitar", ctx = {}) {
  if (figure.type === "instrument" || figure.type === "try") {
    // El instrumento elegido, para tocarlo: notas marcadas o «Escúchala» (@saul-music/instruments).
    return el("div", { class: "lo-fig lo-fig--play" }, instrumentFigure({
      instrument, mode: figure.type === "try" ? "try" : "explore", notes: figure.notes, ask: figure.ask,
      given: figure.given, prompt: figure.prompt, frets: figure.frets, keys: figure.keys, play: ctx.play,
      onStrings: figure.onStrings, atFrets: figure.atFrets, places: figure.places,
    }));
  }
  if (figure.type === "song" || figure.type === "progression") return songFigure(figure, ctx);
  if (figure.type === "bars") return barsFigure(figure, ctx);
  if (figure.type === "stack") return el("div", { class: "lo-fig lo-fig-stack" }, figure.items.map((f) => figureNode(f, instrument, ctx)));
  if (figure.type === "names") {
    return el("div", { class: "lo-fig lo-fig-names" }, figure.items.map((it) =>
      el("figure", { class: "lo-fig-name", ...(it.tone ? { "data-tone": it.tone } : {}) },
        el("b", { class: "lo-fig-name__big" }, chordLabel(it.name)), it.note ? el("small", {}, rich(it.note)) : "")));
  }
  if (figure.type === "cycle") return cycleFigure(ctx);
  if (figure.type === "chords" && instrument !== "guitar") {
    return figureNode({ type: instrument === "keyboard" ? "keychords" : "basschords", items: figure.items.map((it) => convertChord(it, instrument)) }, instrument);
  }
  if (figure.type === "keychords") {
    // Acordes en el teclado: { items: [{ name, midis, note? }] }; la raíz (la nota más grave) va destacada.
    return el("div", { class: "lo-fig lo-fig-chords lo-fig-chords--keys" },
      figure.items.map((it) => el("figure", { class: "lo-fig-chord" },
        drawKeyboard({ ...keysFor(it.midis), marks: it.midis.map((m, i) => ({ midi: m, kind: i === 0 ? "source" : "answer" })), label: `Teclas de ${it.name}` }),
        caption(it))));
  }
  if (figure.type === "basschords") {
    // Arpegios en el bajo: { items: [{ name, dots, note? }] }.
    return el("div", { class: "lo-fig lo-fig-chords lo-fig-chords--bass" },
      figure.items.map((it) => el("figure", { class: "lo-fig-chord" }, drawBassBox({ dots: it.dots, label: `Arpegio de ${it.name} en el bajo` }), caption(it))));
  }
  if (figure.type === "keyboard") {
    return figure.caption
      ? el("figure", { class: "lo-fig lo-fig-kb" }, drawKeyboard(figure), el("figcaption", {}, rich(figure.caption)))
      : el("div", { class: "lo-fig" }, drawKeyboard(figure));
  }
  if (figure.type === "notes") {
    return el("div", { class: "lo-fig lo-keys" },
      LETTERS.map((n, k) => el("span", { class: "lo-key", style: `--k:${k}` }, noteLabel(n), el("small", {}, spoken(n)))));
  }
  if (figure.type === "chords") {
    // Diagramas de guitarra: { type: "chords", items: [{ name, shape: { f, d, b }, note? }] } (f = traste por cuerda de la 6ª a la 1ª)
    return el("div", { class: "lo-fig lo-fig-chords" },
      figure.items.map((it) => el("figure", { class: "lo-fig-chord" }, drawChordBox(it.shape, { label: `Diagrama de ${it.name}` }), caption(it))));
  }
  return el("table", { class: "ap-table" },
    el("thead", {}, el("tr", {}, figure.head.map((h) => el("th", { scope: "col" }, rich(h))))),
    el("tbody", {}, figure.rows.map((row) => el("tr", {}, row.map((c) => el("td", {}, rich(c)))))));
}

const CYCLE_MIDI = [60, 62, 64, 65, 67, 69, 71]; // C4 a B4
/**
 * Las siete letras en círculo, como un reloj (C arriba y en el sentido de las agujas). Las dos flechas destacadas son las que
 * cuesta recordar: de G se pasa a A y de B se vuelve a C. Cada letra se toca para oírla.
 */
function cycleFigure(ctx) {
  const size = 300;
  const c = size / 2;
  const r = 108;
  const at = (i, rad = r) => {
    const a = ((-90 + (i * 360) / 7) * Math.PI) / 180;
    return [c + rad * Math.cos(a), c + rad * Math.sin(a)];
  };
  const gap = 17; // grados que la flecha deja libres junto a cada letra
  const arc = (i) => {
    const a0 = -90 + (i * 360) / 7 + gap;
    const a1 = -90 + ((i + 1) * 360) / 7 - gap;
    const p = (a) => [c + r * Math.cos((a * Math.PI) / 180), c + r * Math.sin((a * Math.PI) / 180)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const turn = new Set([4, 6]); // G → A y B → C
  const root = svg("svg", { class: "lo-fig-cycle__svg", viewBox: `0 0 ${size} ${size}`, role: "group", "aria-label": "Las siete letras en círculo: después de G viene A y después de B vuelve C" });
  const defs = svg("defs");
  for (const kind of ["step", "turn"]) {
    const m = svg("marker", { id: `lo-fig-cycle-${kind}`, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "5", markerHeight: "5", orient: "auto-start-reverse" });
    m.append(svg("path", { d: "M0 0 L10 5 L0 10 z", class: `lo-fig-cycle__head lo-fig-cycle__head--${kind}` }));
    defs.append(m);
  }
  root.append(defs);
  for (let i = 0; i < 7; i += 1) {
    const kind = turn.has(i) ? "turn" : "step";
    root.append(svg("path", { d: arc(i), class: `lo-fig-cycle__arrow lo-fig-cycle__arrow--${kind}`, "marker-end": `url(#lo-fig-cycle-${kind})` }));
  }
  LETTERS.forEach((n, i) => {
    const [x, y] = at(i);
    const g = svg("g", { class: "lo-fig-cycle__note", role: "button", tabindex: "0", "aria-label": `${n}, se dice ${spoken(n)}` });
    const sound = () => ctx.play?.(CYCLE_MIDI[i]);
    g.addEventListener("click", sound);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        sound();
      }
    });
    g.append(svg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: "27" }));
    g.append(svg("text", { x: x.toFixed(1), y: (y + 2).toFixed(1), class: "lo-fig-cycle__letter" }, n));
    g.append(svg("text", { x: x.toFixed(1), y: (y + 17).toFixed(1), class: "lo-fig-cycle__latin" }, spoken(n)));
    root.append(g);
  });
  return el("figure", { class: "lo-fig lo-fig-cycle" }, root,
    el("figcaption", {}, rich("Después de G viene A. Después de B vuelve C. Toca una letra para oírla.")));
}

