// «Compases» (S183): uno o varios compases dibujados como los dibuja el juego «Lee los compases» (acordes por partes, arco, silencio,
// gris), con los tiempos debajo y, si se pide, qué pasa en cada uno (golpe, sigue o silencio) y un botón para oírlos.
import { barNode, hits, makeBar } from "@saul-music/lo-read-bars";
import { el } from "@saul-music/lo-kit";
import { chordMidis, chordShape, isPlayable } from "./song.js";
import { preparingLabel, READY_TIMEOUT_MS, waitReady } from "./ready.js";

const BEAT = 0.6;
const WORD = { hit: "golpe", hold: "sigue", off: "silencio" };

/** Un compás a partir de su forma corta: "C", "%", ["C","G"], ["C","_","G","."], [["C",3],["G",1]] o { parts, meter, repeat }. */
export function buildBars(specs, defaultMeter = 4) {
  const out = [];
  for (const spec of specs) {
    const o = Array.isArray(spec) || typeof spec === "string" ? { parts: spec } : spec;
    if (o.parts === "%") {
      if (!out.length) throw new Error("Un % no puede abrir la grilla");
      out.push({ ...out.at(-1), repeat: true });
      continue;
    }
    out.push(makeBar(Array.isArray(o.parts) ? o.parts : [o.parts], { meter: o.meter ?? defaultMeter, repeat: Boolean(o.repeat) }));
  }
  return out;
}

/** Qué pasa en cada tiempo: golpe (empieza un acorde), sigue (el acorde continúa) o silencio. */
export function beatStates(bar) {
  const out = [];
  for (const s of bar.slots) {
    for (let i = 0; i < s.beats; i += 1) out.push(s.kind === "rest" ? "off" : s.kind === "chord" && i === 0 ? "hit" : "hold");
  }
  return out;
}

function timeline(bar, words) {
  return el("div", { class: "lo-fig-tl", "aria-hidden": "true" }, beatStates(bar).map((st, i) =>
    el("span", { class: `lo-fig-tl__beat is-${st}` }, el("small", {}, String(i + 1)), words ? el("b", {}, WORD[st]) : "")));
}

/** Los acordes que suenan y cuándo (en tiempos desde el inicio); un arco al inicio alarga el acorde del compás anterior. */
export function scheduleOf(bars) {
  const events = [];
  let at = 0;
  for (const bar of bars) {
    let carry = 0;
    for (const s of bar.slots) { if (s.kind !== "tie") break; carry += s.beats; }
    if (carry && events.length) events.at(-1).beats += carry;
    for (const h of hits(bar)) events.push({ at: at + h.at, chord: h.chord, beats: h.beats });
    at += bar.meter;
  }
  return { events, beats: at };
}

/**
 * @param {object} f  { name, title?, times?, meter?, clef?, cols?, bars: [...], captions?: [...], timeline?, words?, play?, caption? }
 * @param {object} ctx  { sound, voiced, resume }
 */
export function barsFigure(f, { sound, voiced, resume = () => {} } = {}) {
  const bars = buildBars(f.bars, f.meter ?? 4);
  const cards = Boolean(f.captions || f.timeline);
  const cols = f.cols ?? Math.min(bars.length, 4);
  const nodes = bars.map((b, i) => barNode(b, { clef: Boolean(f.clef) && i === 0 }));
  const body = cards
    ? el("div", { class: "lo-fig-bars__cards", style: `--cols:${cols}`, role: "list", "aria-label": f.name }, bars.map((b, i) =>
      el("div", { class: "lo-fig-bars__card", role: "listitem" },
        el("div", { class: "lo-rb__grid lo-rb__grid--one lo-fig-bars__one" }, nodes[i]),
        f.timeline ? timeline(b, f.words) : "",
        f.captions?.[i] ? el("p", { class: "lo-fig-bars__cap" }, f.captions[i]) : "")))
    : el("div", { class: "lo-rb__grid", style: `--cols:${cols}`, role: "list", "aria-label": f.name }, nodes);
  const head = f.title ? el("p", { class: "lo-rb__title" }, f.title, f.times > 1 ? el("span", { class: "lo-rb__times" }, `× ${f.times}`) : "") : "";
  const playable = f.play && sound && bars.every((b) => b.slots.every((s) => s.kind !== "chord" || isPlayable(s.chord)));
  const btn = playable ? el("button", { class: "lo-btn lo-btn--ghost lo-btn--sm", type: "button" }, "▶ Oír") : null;
  const root = el("figure", { class: "lo-fig lo-fig-bars" }, el("div", { class: "lo-rb" }, head, body),
    btn ? el("div", { class: "lo-fig-actions" }, btn) : "", f.caption ? el("figcaption", {}, f.caption) : "");
  if (btn) {
    let timers = [];
    let busy = false;
    const stop = () => { timers.forEach(clearTimeout); timers = []; busy = false; btn.textContent = "▶ Oír"; nodes.forEach((n) => n.classList.remove("is-now")); };
    btn.addEventListener("click", async () => {
      if (busy) return stop();
      busy = true;
      resume();
      const ready = sound.preload();
      if (!sound.isReady()) {
        btn.textContent = preparingLabel(sound.progress());
        const off = sound.onProgress((p) => { if (busy) btn.textContent = preparingLabel(p); });
        await waitReady(ready, READY_TIMEOUT_MS);
        off();
        if (!busy) return;
      }
      btn.textContent = "■ Detener";
      // Con «× 2» la sección suena dos veces seguidas, como en el tema.
      const played = Array.from({ length: Math.max(1, f.times ?? 1) }, () => bars).flat();
      const { events, beats } = scheduleOf(played);
      const lead = 0.15;
      for (let b = 0; b < beats; b += 1) sound.click({ delay: lead + b * BEAT, accent: b % bars[0].meter === 0 });
      for (const e of events) sound.chord(chordShape(e.chord) ? voiced(chordShape(e.chord)) : chordMidis(e.chord), { delay: lead + e.at * BEAT, strum: 0.02, duration: e.beats * BEAT * 0.97, sustain: true });
      let t = 0;
      played.forEach((b, i) => {
        timers.push(setTimeout(() => { if (!root.isConnected) return stop(); nodes.forEach((n, k) => n.classList.toggle("is-now", k === i % bars.length)); }, (lead + t * BEAT) * 1000));
        t += b.meter;
      });
      timers.push(setTimeout(stop, (lead + beats * BEAT) * 1000));
    });
  }
  return root;
}
