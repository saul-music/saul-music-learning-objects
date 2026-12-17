// «En un tema» (C87): unos compases de un tema de la Biblioteca dentro de una diapositiva. Los compases se copian de la
// transcripción de Acordia al escribir la lección (acordes y estructura, nunca letra ni audio de terceros, C55). Se dibujan
// como la grilla del sitio, suenan con el instrumento elegido y enlazan a la página del tema si sigue publicado.
import { shapesOf } from "@saul-music/lo-chord-shapes";
import { Chord, Note } from "tonal";
import { chordLabel, el } from "@saul-music/lo-kit";
import { preparingLabel, READY_TIMEOUT_MS, waitReady } from "./ready.js";

const QUALITY = { "": "major", m: "minor", 7: "7" };
const ROOT_ALIAS = { Db: "C#", "D#": "Eb", "G#": "Ab", "A#": "Bb", Gb: "F#" };

/** Un acorde de la grilla que sabemos tocar: mayor, menor o de séptima. `null` si no. */
export function parseChord(name) {
  const m = /^([A-G](?:#|b)?)(m|7)?$/.exec(name ?? "");
  if (!m) return null;
  const root = ROOT_ALIAS[m[1]] ?? m[1];
  const quality = QUALITY[m[2] ?? ""];
  return shapesOf(root, quality)?.[0] ? { root, quality } : null;
}

/**
 * Las notas (MIDI) de un acorde que no tiene forma de guitarra en la base: maj7, 6, con bajo, dim7… (O52). `null` si tonal no lo conoce.
 * La raíz queda en la octava 3; con bajo («G/B»), el bajo va una octava más abajo.
 */
export function chordMidis(name) {
  const [body, bass] = String(name ?? "").split("/");
  if (bass !== undefined && !/^[A-G][#b]?$/.test(bass)) return null;
  const c = Chord.get(body);
  if (c.empty || !c.notes.length) return null;
  const root = Note.chroma(c.notes[0]);
  const out = c.notes.map((n) => 48 + root + ((Note.chroma(n) - root + 12) % 12));
  if (bass !== undefined) out.unshift(36 + Note.chroma(bass));
  return [...new Set(out)].sort((a, b) => a - b);
}

/** ¿Se puede tocar el acorde en una figura? Sí si tiene forma de guitarra o tonal lo conoce. */
export const isPlayable = (name) => Boolean(parseChord(name) || chordMidis(name));

/** La forma de guitarra (la primera posición, abierta si existe) de un acorde. */
export const chordShape = (name) => {
  const c = parseChord(name);
  return c ? shapesOf(c.root, c.quality)[0] : null;
};

/** Cada casilla con su acorde: `%` repite el compás anterior. */
export function expandBars(bars) {
  const out = [];
  for (const b of bars) {
    if (b === "%") {
      if (!out.length) throw new Error("Un % no puede abrir la grilla");
      out.push({ chord: out.at(-1).chord, repeat: true });
    } else out.push({ chord: b, repeat: false });
  }
  return out;
}

/** Duración de un compás en segundos: tiempos × 60 / bpm. */
export const barSeconds = ({ bpm, meter }) => (meter[0] * 60) / bpm;

/**
 * Unos compases para oír y leer. Con `slug` es un tema de la Biblioteca (título, artista y enlace a su página); sin él, una
 * progresión que no dice de dónde sale (`name`, que solo lee el lector de pantalla).
 * @param {object} f  { slug, title, artist, version, section, meter: [tiempos, figura], bpm, bars: ["D", "%", …] }
 *                    o { name, meter, bpm, bars }
 * @param {object} ctx
 * @param {object} ctx.sound  el sonido del instrumento (chord, click, preload, isReady, progress, onProgress)
 * @param {(shape: object) => number[]} ctx.voiced  las notas de una forma de guitarra en el instrumento elegido
 * @param {() => void} ctx.resume  reanuda el audio (dentro del gesto)
 * @param {(slug: string) => Promise<boolean>} ctx.isPublished
 * @param {(slug: string) => string|null} ctx.hrefOf  la página del tema (sin ella no hay enlace)
 */
export function songFigure(f, { sound, voiced, resume = () => {}, isPublished = async () => false, hrefOf = () => null }) {
  const cells = expandBars(f.bars);
  const [beats, unit] = f.meter;
  const barNodes = cells.map((c, i) => el("div", {
    class: `lo-rb__bar${c.repeat ? " is-repeat" : ""}${i === 0 ? " has-clef" : ""}`,
    role: "listitem",
    "aria-label": `Compás ${i + 1}: ${c.chord}${c.repeat ? ", se repite" : ""}`,
  },
  i === 0 ? el("span", { class: "lo-rb__clef", "aria-hidden": "true" }, el("b", {}, String(beats)), el("b", {}, String(unit))) : "",
  el("span", { class: "lo-rb__part" }, chordLabel(c.chord))));
  const playBtn = el("button", { class: "lo-btn lo-btn--ghost lo-btn--sm", type: "button", onclick: toggle }, "▶ Oír estos compases");
  const meterText = `${beats}/${unit} · ♩ = ${f.bpm}`;
  const isSong = Boolean(f.slug);
  const open = isSong
    ? el("a", { class: "lo-btn lo-btn--ghost lo-btn--sm lo-fig-song__open", href: hrefOf(f.slug) ?? "#", target: "_blank", rel: "noopener", hidden: "" }, "Abrir el tema ↗")
    : "";
  const head = isSong
    ? [el("span", {}, el("b", {}, `«${f.title}»`), ` · ${f.artist}`), el("small", {}, `${f.section} · versión ${f.version} · ${meterText}`)]
    : [el("small", {}, meterText)]; // el nombre ya es el título de la diapositiva: queda para el lector de pantalla
  const gridLabel = isSong ? `${f.section} de «${f.title}», ${cells.length} compases` : `${f.name}, ${cells.length} compases`;
  const root = el("figure", { class: "lo-fig lo-fig-song" },
    el("figcaption", { class: "lo-fig-song__head" }, ...head),
    el("div", { class: "lo-rb" }, el("div", { class: "lo-rb__grid", style: "--cols:4", role: "list", "aria-label": gridLabel }, barNodes)),
    el("div", { class: "ap-listen" }, playBtn, open));
  if (isSong) isPublished(f.slug).then((yes) => { if (yes && hrefOf(f.slug)) open.removeAttribute("hidden"); }).catch(() => {});

  const label = playBtn.textContent;
  let timers = [];
  let playing = false;

  function mark(i) {
    barNodes.forEach((n, k) => n.classList.toggle("is-now", k === i));
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    playing = false;
    mark(-1);
    playBtn.textContent = label;
    playBtn.removeAttribute("aria-pressed");
  }

  async function toggle() {
    if (playing) return stop();
    resume();
    playing = true;
    playBtn.setAttribute("aria-pressed", "true");
    const ready = sound.preload();
    if (!sound.isReady()) {
      // Mientras faltan muestras, el botón dice cuánto va (S169); suena cuando llegan o a los 10 s.
      playBtn.textContent = preparingLabel(sound.progress());
      const off = sound.onProgress((p) => { if (playing) playBtn.textContent = preparingLabel(p); });
      await waitReady(ready, READY_TIMEOUT_MS);
      off();
      if (!playing) return;
    }
    playBtn.textContent = "■ Detener";
    const bar = barSeconds(f);
    const beat = bar / beats;
    // Un compás por vez: así «Detener» o salir de la diapositiva corta lo que falta.
    cells.forEach((c, i) => {
      timers.push(setTimeout(() => {
        if (!root.isConnected) return stop();
        mark(i);
        sound.chord(voiced(chordShape(c.chord)), { strum: 0.03, duration: bar * 0.95 });
        for (let b = 0; b < beats; b++) sound.click({ delay: b * beat, accent: b === 0 });
      }, i * bar * 1000));
    });
    timers.push(setTimeout(stop, cells.length * bar * 1000));
  }

  return root;
}
