// OA «La misma nota en otra cuerda»: contenido, actividad y evaluación.
// Uso: mount(elemento, { sampler, sfx, metadata, cover, next, instrument }) → devuelve una función para desmontar.
// Con el instrumento (O30): guitarra (6 cuerdas, por defecto), bajo (4 cuerdas) o teclado (la misma nota en la otra octava).
import {
  BASS_TUNING, celebrate, countdown, createRun, createShell, drawKeyboard, el, feedback, forInstrument, hud, instrumentId,
  loadBest, noteLabel, pretty, questionCard, renderIntro, renderResults, saveResult, svg,
} from "@saul-music/lo-kit";
import { drawFretboard, geometry, MAX_FRET, ordinal, stringCount } from "@saul-music/instruments";
import { isCorrect, KEYS, makeQuestion, midiAt, noteName, octaveRelation, octaveZone, OPEN_STRINGS, spokenName } from "./theory.js";

export * from "./theory.js";

const ROUNDS = 10;

// El mástil lo dibuja la librería de instrumentos (O35); este juego le pone sus clases, así su estilo no cambia.
// Pantallas angostas: el mástil va vertical para que quepan los 12 trastes sin desplazar.
const VERTICAL_BELOW = 600; // px de ancho del contenedor

/** El mástil completo (trastes 0 a 12); `targets` son los trastes que se pueden tocar en la cuerda destacada. */
function drawBoard({ orientation, tuning = OPEN_STRINGS, highlight, marks = [], targets = [], onPick }) {
  const node = drawFretboard({
    orientation, tuning, highlight, marks,
    targets: targets.map((fret) => ({ string: highlight, fret })),
    onPick: onPick && ((p) => onPick(p.fret)),
  });
  node.classList.add("lo-fn__board", `lo-fn__board--${orientation}`);
  if (stringCount(tuning) === 4) node.classList.add("lo-fn__board--bass");
  return node;
}

/** Ejemplo de la intro en el teclado: la misma nota en las dos octavas. */
function buildKeyDemo(example, play) {
  const [a, b] = [example.from.midi, example.to.midi];
  const node = drawKeyboard({
    from: KEYS.from, to: KEYS.to, zone: [b - (b % 12), b - (b % 12) + 11],
    marks: [{ midi: a, kind: "source", label: noteName(a) }, { midi: b, kind: "answer", label: noteName(b) }],
    label: `Teclado con ${noteName(a)} en las dos octavas`,
  });
  node.classList.add("lo-fn__keys");
  return { node, caption: example.caption, onReplay: () => { play(a); play(b, 0.9); } };
}

/** Ejemplo de la intro: la misma nota en dos cuerdas, unidas por un arco que se dibuja. */
function buildDemo(example, orientation, play, tuning = OPEN_STRINGS) {
  const exMidi = midiAt(example.from.string, example.from.fret, tuning);
  const node = drawBoard({
    orientation,
    tuning,
    highlight: example.to.string,
    marks: [
      { kind: "source", string: example.from.string, fret: example.from.fret, label: noteName(exMidi) },
      { kind: "answer", string: example.to.string, fret: example.to.fret, label: noteName(exMidi) },
    ],
  });
  // Recorte a los trastes 0 a 8: el ejemplo no necesita más y así se lee en celular.
  const g = geometry(orientation, stringCount(tuning));
  const cut = g.L.nut + 8 * g.fretW + 4;
  node.setAttribute("viewBox", g.v ? `0 0 ${g.L.width} ${cut}` : `0 0 ${cut} ${g.L.height}`);
  // Arco entre las dos notas, curvado hacia afuera del mástil y recortado al borde de cada círculo.
  const P1 = g.pt(g.along(example.from.fret), g.across(example.from.string));
  const P2 = g.pt(g.along(example.to.fret), g.across(example.to.string));
  const dx = P2.x - P1.x, dy = P2.y - P1.y, len = Math.hypot(dx, dy);
  let nx = -dy / len, ny = dx / len;
  if (g.v ? nx < 0 : ny > 0) { nx = -nx; ny = -ny; } // horizontal: hacia arriba; vertical: hacia la derecha
  const ux = dx / len, uy = dy / len, r = 24;
  const A = { x: P1.x + ux * r, y: P1.y + uy * r };
  const B = { x: P2.x - ux * r, y: P2.y - uy * r };
  const bend = len * 0.45;
  const Cx = (A.x + B.x) / 2 + nx * bend, Cy = (A.y + B.y) / 2 + ny * bend;
  node.insertBefore(svg("path", { d: `M${A.x},${A.y} Q${Cx},${Cy} ${B.x},${B.y}`, class: "demo-arc", pathLength: 1 }), node.querySelector(".mark"));
  node.classList.add("lo-fn__board--demo");
  const onReplay = () => {
    node.classList.remove("is-playing");
    void node.getBoundingClientRect(); // reinicia la animación
    node.classList.add("is-playing");
    play(exMidi);
    play(midiAt(example.to.string, example.to.fret, tuning), 0.9);
  };
  requestAnimationFrame(() => node.classList.add("is-playing"));
  return { node, caption: example.caption, onReplay };
}

export function mount(container, { sampler, sfx, metadata: meta, cover, next, instrument }) {
  const inst = instrumentId(instrument);
  const metadata = forInstrument(meta, inst);
  const keys = inst === "keyboard";
  const tuning = inst === "bass" ? BASS_TUNING : OPEN_STRINGS;
  const run = createRun(ROUNDS);
  const play = (midi, delay = 0) => sampler?.play(midi, { delay });
  const { root, screen } = createShell(container, "lo-quiz lo-fn", sampler);
  let q = null;
  let fresh = false;
  let playing = false;

  // El teclado no cambia de orientación: dos octavas caben a lo ancho.
  const orientation = () => (keys ? "horizontal" : screen.clientWidth < VERTICAL_BELOW ? "vertical" : "horizontal");
  let shown = null; // orientación dibujada en la pregunta actual (null fuera de una pregunta)
  let lastResult;
  // Se espera a que el tamaño se asiente: un cambio pasajero no debe redibujar (y cortar la animación).
  let resizeTimer;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (shown && shown !== orientation()) render(lastResult); }, 150);
  };
  addEventListener("resize", onResize);

  function intro() {
    shown = null;
    playing = false;
    renderIntro(screen, {
      metadata, rounds: ROUNDS, cover, best: loadBest(metadata.id),
      demo: keys ? buildKeyDemo(metadata.pedagogy.example, play) : buildDemo(metadata.pedagogy.example, orientation(), play, tuning), onStart: start,
      hint: `${keys ? "Toca la tecla en el teclado" : "Toca el traste en el mástil"}. Acierta rápido para sumar bono y encadena aciertos para el combo.`,
    });
  }

  async function start() {
    sfx?.unlock();
    sampler?.preload();
    run.reset();
    screen.replaceChildren();
    await countdown(root, sfx);
    playing = true;
    nextQuestion();
  }

  function nextQuestion() {
    run.round += 1;
    q = makeQuestion(Math.random, { maxFret: MAX_FRET, instrument: inst });
    fresh = true;
    render(null);
    run.startQuestion();
    play(q.midi);
  }

  function pickKey(midi) {
    if (!playing || q.answered) return;
    q.answered = true;
    const ok = isCorrect(q, midi);
    const answer = q.answers[0];
    const result = run.record(ok, `${noteName(q.midi)} (${ordinal(q.source)} octava) → en la ${ordinal(q.target)} octava. Elegiste ${noteName(midi)}.`);
    play(q.midi);
    play(answer, 0.8);
    render({ ...result, picked: midi, answer }, true);
  }

  function pick(fret) {
    if (!playing || q.answered) return;
    if (keys) return pickKey(fret);
    q.answered = true;
    const ok = isCorrect(q, fret);
    const answerFret = ok ? fret : q.answers[0];
    const result = run.record(ok, `${noteName(q.midi)} (${ordinal(q.source)} cuerda, traste ${q.fret}) → en la ${ordinal(q.target)} cuerda: traste ${q.answers.join(" o ")}. Elegiste el ${fret}.`);
    play(q.midi);
    play(midiAt(q.target, answerFret, tuning), 0.8);
    render({ ...result, picked: fret, answerFret }, true);
  }

  /** La pregunta en el teclado: la tecla mostrada y la octava donde buscarla. */
  function renderKeys(result, justAnswered, entering) {
    const name = noteName(q.midi);
    const label = pretty(name);
    const marks = [{ midi: q.midi, kind: "source", label }];
    let text = "";
    if (result) {
      marks.push({ midi: result.answer, kind: "answer", label });
      if (!result.ok) marks.push({ midi: result.picked, kind: "miss", label: "✕" });
      const rel = octaveRelation(q.midi, result.answer);
      text = result.ok ? `Es ${rel}: la misma tecla, doce teclas más ${result.answer > q.midi ? "arriba" : "abajo"}.` : `Esa tecla es ${noteName(result.picked)}. ${name} está doce teclas más ${result.answer > q.midi ? "arriba" : "abajo"}: ${rel}.`;
    }
    // Una octava por teclado: lado a lado en pantallas anchas y una sobre otra en el celular, para que cada tecla tenga
    // tamaño de dedo (las dos octavas en una fila dejaban teclas de 20 px).
    const board = el("div", { class: "lo-fn__octaves" }, [1, 2].map((n) => {
      const [from, to] = octaveZone(n);
      const here = n === q.target;
      const keys = drawKeyboard({
        from, to, marks: marks.filter((x) => x.midi >= from && x.midi <= to), zone: here ? q.zone : undefined,
        targets: here && !result ? Array.from({ length: 12 }, (_, i) => from + i) : [],
        onPick: pick,
        keyLabel: (m) => `Tecla ${noteName(m)} de la ${ordinal(n)} octava`,
        label: `${ordinal(n)} octava${here ? ": aquí se busca" : ""}`,
      });
      keys.classList.add("lo-fn__keys");
      return el("figure", { class: `lo-fn__octave${here ? " is-target" : ""}` }, keys, el("figcaption", {}, `${ordinal(n)} octava`));
    }));
    const wrap = el("div", { class: `lo-panel lo-fn__board-wrap${entering ? " is-entering" : ""}` }, board);
    const stage = el("div", { class: "lo-stage" }, wrap);
    screen.replaceChildren(
      hud(run, { sfx, answered: Boolean(result), gained: justAnswered ? result?.gained ?? 0 : 0 }),
      questionCard({
        eyebrow: "Esta nota es",
        big: noteLabel(name),
        spoken: spokenName(q.midi),
        sub: `${ordinal(q.source)} octava`,
        ask: ["¿Dónde está en la ", el("strong", {}, `${ordinal(q.target)} octava`), "?"],
        entering,
      }),
      stage,
      feedback(text, result ? result.ok : null),
      el("div", { class: "lo-actions" },
        el("button", { class: "lo-btn lo-btn--ghost lo-listen", onclick: () => play(q.midi) }, "▶ Escuchar la nota"),
        result ? el("button", { class: "lo-btn lo-btn--game lo-btn--next", onclick: advance }, run.last ? "Ver resultado" : "Siguiente", el("kbd", {}, "Enter")) : ""),
    );
    if (result && justAnswered) {
      const anchor = stage.querySelector(result.ok ? ".key-mark.is-answer" : ".key-mark.is-miss");
      celebrate({ host: root, stage, result, anchor, shake: wrap, sfx });
    }
  }

  function render(result, justAnswered = false) {
    lastResult = result;
    shown = orientation();
    const entering = fresh;
    fresh = false;
    if (keys) return renderKeys(result, justAnswered, entering);
    const name = noteName(q.midi);
    const label = pretty(name);
    const marks = [{ kind: "source", string: q.source, fret: q.fret, label }];
    let text = "";
    if (result) {
      for (const f of q.answers) marks.push({ kind: "answer", string: q.target, fret: f, label });
      if (!result.ok) marks.push({ kind: "miss", string: q.target, fret: result.picked, label: "✕" });
      const rel = octaveRelation(q.midi, midiAt(q.target, result.answerFret, tuning));
      const where = q.answers.map((f) => `traste ${f}`).join(" y ");
      text = result.ok
        ? `Es ${rel}.`
        : `En el traste ${result.picked} suena ${noteName(midiAt(q.target, result.picked, tuning))}. ${name} está en el ${where}: ${rel}.`;
    }
    const board = drawBoard({
      orientation: shown,
      tuning,
      highlight: q.target,
      marks,
      targets: result ? [] : Array.from({ length: MAX_FRET + 1 }, (_, f) => f),
      onPick: pick,
    });
    const wrap = el("div", { class: `lo-panel lo-fn__board-wrap${entering ? " is-entering" : ""}` }, board);
    const stage = el("div", { class: "lo-stage" }, wrap);
    screen.replaceChildren(
      hud(run, { sfx, answered: Boolean(result), gained: justAnswered ? result?.gained ?? 0 : 0 }),
      questionCard({
        eyebrow: "Esta nota es",
        big: noteLabel(name),
        spoken: spokenName(q.midi),
        sub: `${ordinal(q.source)} cuerda · traste ${q.fret}`,
        ask: ["¿Dónde está en la ", el("strong", {}, `${ordinal(q.target)} cuerda`), "?"],
        entering,
      }),
      stage,
      feedback(text, result ? result.ok : null),
      el("div", { class: "lo-actions" },
        el("button", { class: "lo-btn lo-btn--ghost lo-listen", onclick: () => play(q.midi) }, "▶ Escuchar la nota"),
        result ? el("button", { class: "lo-btn lo-btn--game lo-btn--next", onclick: advance }, run.last ? "Ver resultado" : "Siguiente", el("kbd", {}, "Enter")) : ""),
    );
    if (result && justAnswered) {
      const anchor = stage.querySelector(result.ok ? ".mark--answer .dot" : ".mark--miss .dot");
      celebrate({ host: root, stage, result, anchor, shake: wrap, sfx });
    }
  }

  function advance() {
    if (!playing || !q?.answered) return;
    if (run.last) summary();
    else nextQuestion();
  }

  function summary() {
    shown = null;
    playing = false;
    renderResults(screen, run, { sfx, next, save: (r) => saveResult(metadata.id, r), onRestart: start, onBack: intro });
  }

  function onKey(e) {
    if (e.key === "Enter" && playing && q?.answered && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      advance();
    }
  }
  addEventListener("keydown", onKey);

  intro();
  return () => {
    removeEventListener("resize", onResize);
    removeEventListener("keydown", onKey);
    clearTimeout(resizeTimer);
    container.replaceChildren();
  };
}
