// Piezas de pantalla de Aprende. Todo texto entra al DOM con nodos de texto (`el`/`rich`), nunca con innerHTML.
import { drawChordBox, shapeMidis } from "@saul-music/lo-chord-shapes";
import { bassArpeggio, chordLabel, closeVoicing, drawBassBox, drawKeyboard, el, LETTERS, noteLabel, rich, spoken, starIcon } from "@saul-music/lo-kit";

export const stars = (n) => el("span", { class: "ap-stars", role: "img", "aria-label": `${n} de 3 estrellas` }, [0, 1, 2].map((i) => starIcon(i < n)));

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

/** Dibuja la figura de una diapositiva para un instrumento (ver lessons/basico.js y lessons/intermedio.js). */
export function figureNode(figure, instrument = "guitar") {
  if (figure.type === "chords" && instrument !== "guitar") {
    return figureNode({ type: instrument === "keyboard" ? "keychords" : "basschords", items: figure.items.map((it) => convertChord(it, instrument)) }, instrument);
  }
  if (figure.type === "keychords") {
    // Acordes en el teclado: { items: [{ name, midis, note? }] }; la raíz (la nota más grave) va destacada.
    return el("div", { class: "ap-figure ap-chords ap-chords--keys" },
      figure.items.map((it) => el("figure", { class: "ap-chord" },
        drawKeyboard({ ...keysFor(it.midis), marks: it.midis.map((m, i) => ({ midi: m, kind: i === 0 ? "source" : "answer" })), label: `Teclas de ${it.name}` }),
        caption(it))));
  }
  if (figure.type === "basschords") {
    // Arpegios en el bajo: { items: [{ name, dots, note? }] }.
    return el("div", { class: "ap-figure ap-chords ap-chords--bass" },
      figure.items.map((it) => el("figure", { class: "ap-chord" }, drawBassBox({ dots: it.dots, label: `Arpegio de ${it.name} en el bajo` }), caption(it))));
  }
  if (figure.type === "keyboard") return el("div", { class: "ap-figure" }, drawKeyboard(figure));
  if (figure.type === "notes") {
    return el("div", { class: "ap-figure lo-keys" },
      LETTERS.map((n, k) => el("span", { class: "lo-key", style: `--k:${k}` }, noteLabel(n), el("small", {}, spoken(n)))));
  }
  if (figure.type === "chords") {
    // Diagramas de guitarra: { type: "chords", items: [{ name, shape: { f, d, b }, note? }] } (f = traste por cuerda de la 6ª a la 1ª)
    return el("div", { class: "ap-figure ap-chords" },
      figure.items.map((it) => el("figure", { class: "ap-chord" }, drawChordBox(it.shape, { label: `Diagrama de ${it.name}` }), caption(it))));
  }
  return el("table", { class: "ap-table" },
    el("thead", {}, el("tr", {}, figure.head.map((h) => el("th", { scope: "col" }, rich(h))))),
    el("tbody", {}, figure.rows.map((row) => el("tr", {}, row.map((c) => el("td", {}, rich(c)))))));
}

/** Una diapositiva: título, párrafos, figura y botones de oír. */
export function slideCard(slide, { eyebrow, onListen, instrument }) {
  return el("article", { class: "ap-slide" },
    el("p", { class: "ap-kicker" }, rich(eyebrow)),
    el("h2", { tabindex: "-1" }, rich(slide.title)), // tabindex -1: se le pasa el foco al cambiar de diapositiva
    slide.text.map((t) => el("p", {}, rich(t))),
    slide.figure ? figureNode(slide.figure, instrument) : "",
    slide.listen?.length
      ? el("div", { class: "ap-listen" }, slide.listen.map((l) => el("button", { class: "lo-btn lo-btn--ghost lo-btn--sm", type: "button", onclick: () => onListen(l) }, l.label)))
      : "");
}

/** Pantalla con un mensaje y, si hace falta, una acción (entrar, reintentar). */
export function messageView({ title, text, action }) {
  return el("section", { class: "ap-message" },
    el("h1", {}, title),
    el("p", {}, text),
    action ? el(action.href ? "a" : "button", { class: "lo-btn lo-btn--game", href: action.href, type: action.href ? null : "button", onclick: action.onclick }, action.label) : "");
}
