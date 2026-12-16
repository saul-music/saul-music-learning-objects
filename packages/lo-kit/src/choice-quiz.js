// Juego de alternativas: el OA solo aporta las preguntas (y, si quiere, un ejemplo para la intro). Una pregunta también puede
// responderse tocando una figura (un mástil, un teclado) en vez de elegir una alternativa (O37).
// El kit pone el juego: título, cuenta regresiva, marcador, cronómetro, efectos y resultados.
import { el } from "./dom.js";
import { fitScreen } from "./fit.js";
import { renderIntro } from "./intro.js";
import { chordLabel, noteLabel } from "./notes.js";
import { celebrate, centerOnPhone, countdown, createRun, createShell, feedback, hud, questionCard, renderResults, rich } from "./quiz.js";
import { loadBest, saveResult } from "./score.js";

/**
 * Forma de una pregunta (la arma el OA):
 * {
 *   eyebrow?, big?, spoken?, sub?, ask,       // tarjeta (texto o nodos)
 *   bigKind?: "note" | "chord" | "text",      // cómo se escribe `big` si es texto (notas en tipografía musical)
 *   choices: (string | {text: string, node: () => Element, figure?: boolean})[], correct: number,
 *   answerOn?: ({ answer, answered }) => Element,  // en vez de alternativas: la figura que se toca para responder;
 *                                                  // llama a answer(ok, { text?, anchor? }) una vez (cuenta el primer toque)
 *                                                  // y se dibuja de nuevo con answered = true
 *   choiceKind?: "note" | "chord" | "number" | "text",  // cómo se escriben las alternativas de texto
 *   explain: string,                          // se muestra al responder (acierto o error)
 *   recap?: string,                           // línea del repaso si se falla
 *   visual?: (answered: boolean) => Element,  // figura bajo la tarjeta (teclado, escalera…)
 *   onShow?: (sampler) => void,               // al aparecer (p. ej. tocar un acorde)
 *   onAnswer?: (sampler, ok) => void,         // al responder
 *   replay?: { label: string, play: (sampler) => void },   // botón para volver a oír
 *   extras?: { label: string, play: (sampler) => void }[], // botones que aparecen al responder
 * }
 *
 * @param {HTMLElement} container
 * @param {object} o
 * @param {object} o.metadata
 * @param {object} [o.sampler]  música del OA (guitarra)
 * @param {object} [o.sfx]      efectos de sonido del juego
 * @param {string} [o.cover]    portada (URL)
 * @param {{title: string, go: () => void}} [o.next]  siguiente juego del recorrido
 * @param {(rng: () => number, at: { round: number, rounds: number }) => object} o.makeQuestion  `at` dice en qué ronda va la
 *   partida (desde 1), para un juego que sube de dificultad por etapas (O39)
 * @param {(ctx: {sampler: object}) => object} [o.demo]
 * @param {number} [o.rounds]
 * @param {string} [o.className]
 *
 * Quien aloja el juego puede pedir, con atributos en `container` (C88):
 * - `data-lo-fit`: el contenedor tiene un alto fijo (la pantalla completa de Aprende) y cada pregunta cabe en él, con la
 *   barra de abajo (comentario y «Siguiente») siempre a la vista; las figuras se achican si hace falta (ver fit.js).
 * - `data-lo-exit="Volver a la lección"`: una ✕ para salir, en el marcador, la portada y el resultado; avisa con el
 *   evento `lo:exit`.
 */
export function mountChoiceQuiz(container, { metadata, sampler, sfx, cover, next, makeQuestion, demo, rounds = 10, className = "" }) {
  const fit = container.hasAttribute?.("data-lo-fit") ?? false;
  const exitLabel = container.dataset?.loExit;
  const { root, screen } = createShell(container, `lo-quiz ${className}${fit ? " lo-game--fit" : ""}`, sampler);
  const exit = exitLabel ? { label: exitLabel, go: () => root.dispatchEvent(new CustomEvent("lo:exit", { bubbles: true })) } : null;
  const run = createRun(rounds);
  let q = null;
  let fresh = false;
  let playing = false;
  const textOf = (c) => (typeof c === "string" ? c : c.text);

  function view(name) {
    screen.dataset.view = name;
    if (fit) root.scrollTop = 0;
  }

  function intro() {
    playing = false;
    view("intro");
    renderIntro(screen, { metadata, rounds, cover, best: loadBest(metadata.id), demo: demo?.({ sampler }), onStart: start, exit });
  }

  async function start() {
    sfx?.unlock();
    sampler?.preload();
    run.reset();
    view("countdown");
    screen.replaceChildren();
    await countdown(root, sfx);
    playing = true;
    nextQuestion();
  }

  function nextQuestion() {
    run.round += 1;
    q = makeQuestion(Math.random, { round: run.round, rounds });
    fresh = true;
    view("question");
    render(null);
    // Con alto fijo la pregunta ya está entera a la vista; sin él, en el teléfono se centra.
    if (!fit) centerOnPhone(screen);
    run.startQuestion();
    q.onShow?.(sampler);
  }

  function pick(i) {
    if (!playing || q.picked != null) return;
    q.picked = i;
    const result = run.record(i === q.correct, q.recap ?? `${q.ask} → ${textOf(q.choices[q.correct])}`);
    q.onAnswer?.(sampler, result.ok);
    render({ ...result, chosen: i });
  }

  /** Respuesta de una pregunta que se responde tocando su figura (`answerOn`). */
  function answerWith(ok, { text, anchor } = {}) {
    if (!playing || q.picked != null) return;
    q.picked = ok ? "ok" : "miss";
    const result = run.record(Boolean(ok), q.recap ?? q.ask);
    q.onAnswer?.(sampler, result.ok);
    render({ ...result, text, anchor });
  }

  function label(c) {
    if (typeof c !== "string") return c.node();
    if (q.choiceKind === "note") return noteLabel(c);
    if (q.choiceKind === "chord") return chordLabel(c);
    return el("span", { class: q.choiceKind === "number" ? "lo-tile__num" : "lo-tile__text" }, rich(c));
  }

  function bigOf() {
    if (q.big == null || typeof q.big !== "string") return q.big;
    if (q.bigKind === "note") return noteLabel(q.big);
    if (q.bigKind === "chord") return chordLabel(q.big);
    return q.big;
  }

  function render(result) {
    const entering = fresh;
    fresh = false;
    const touch = typeof q.answerOn === "function"
      ? el("div", { class: `lo-panel lo-panel--answer${entering ? " is-entering" : ""}` }, q.answerOn({ answer: answerWith, answered: Boolean(result) }))
      : null;
    const figures = !touch && q.choices.some((c) => typeof c !== "string" && c.figure);
    const tiles = touch ?? el("div", { class: `lo-tiles${figures ? " lo-tiles--figures" : ""} n${q.choices.length}`, role: "group", "aria-label": "Alternativas" },
      q.choices.map((c, i) => {
        let cls = "lo-tile";
        if (result) {
          if (i === q.correct) cls += result.ok ? " is-win" : " is-answer";
          else if (i === result.chosen) cls += " is-lose";
          else cls += " is-dim";
        }
        return el("button", {
          class: cls, style: `--i:${i}`, disabled: result ? "" : null, "aria-label": typeof c === "string" ? null : textOf(c),
          onclick: () => pick(i),
        }, el("span", { class: "lo-tile__key", "aria-hidden": "true" }, String(i + 1)), label(c));
      }));
    const stage = el("div", { class: "lo-stage" },
      q.visual ? el("div", { class: `lo-panel${entering ? " is-entering" : ""}` }, q.visual(Boolean(result))) : "",
      tiles);
    let text = "";
    if (result) text = result.text ?? (result.ok ? q.explain : `Era ${textOf(q.choices[q.correct])}. ${q.explain}`);
    // La barra de abajo (C88): el comentario, los botones para oír, «Reproduciendo…» y «Siguiente», en ese orden.
    const listen = [
      q.replay ? el("button", { class: "lo-btn lo-btn--ghost lo-listen", onclick: () => q.replay.play(sampler) }, rich(q.replay.label)) : "",
      result ? (q.extras ?? []).map((x) => el("button", { class: "lo-btn lo-btn--ghost lo-listen", onclick: () => x.play(sampler) }, rich(x.label))) : "",
    ].flat().filter(Boolean);
    const bar = el("div", { class: `lo-bar${result ? (result.ok ? " is-win" : " is-lose") : ""}` },
      feedback(text, result ? result.ok : null),
      el("div", { class: "lo-actions" },
        listen,
        el("span", { class: "lo-bar__sound" }),
        result ? el("button", { class: "lo-btn lo-btn--game lo-btn--next", onclick: advance }, run.last ? "Ver resultado" : "Siguiente", el("kbd", {}, "Enter")) : ""));
    screen.replaceChildren(
      hud(run, { sfx, answered: Boolean(result), gained: result?.gained ?? 0, exit }),
      questionCard({ ...q, big: bigOf(), bigClass: q.bigKind && q.bigKind !== "text" ? "is-music" : "", entering }),
      stage,
      bar,
    );
    if (fit) fitScreen(root, screen);
    if (result) {
      const anchor = touch ? (result.anchor?.isConnected ? result.anchor : touch) : tiles.querySelectorAll(".lo-tile")[result.chosen];
      celebrate({ host: root, stage, result, anchor, shake: tiles, sfx });
    }
  }

  function advance() {
    if (!playing || q?.picked == null) return;
    if (run.last) summary();
    else nextQuestion();
  }

  function summary() {
    playing = false;
    view("results");
    renderResults(screen, run, { sfx, next, save: (r) => saveResult(metadata.id, r), onRestart: start, onBack: intro, exit });
  }

  // Con alto fijo, la pregunta se vuelve a ajustar si cambia el alto (girar el teléfono, la barra del navegador), si la
  // pantalla crece después de dibujarla (algo que aparece en la barra un instante después) y cuando llegan las fuentes (la
  // tarjeta cambia de alto). El ajuste deja la pantalla de un alto estable, así que no se repite en bucle.
  let refit = 0;
  const fitAgain = () => {
    cancelAnimationFrame(refit);
    refit = requestAnimationFrame(() => { if (screen.dataset.view === "question") fitScreen(root, screen); });
  };
  const watch = fit && typeof ResizeObserver === "function" ? new ResizeObserver(fitAgain) : null;
  watch?.observe(root);
  watch?.observe(screen);
  if (fit) globalThis.document?.fonts?.ready.then(fitAgain);

  // Atajos de teclado: 1 a 4 eligen; Enter pasa a la siguiente. Una tecla que ya atendió la figura (Enter sobre un traste) no
  // cuenta: si no, el mismo Enter que responde pasaría a la pregunta siguiente.
  function onKey(e) {
    if (!playing || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (/^[1-9]$/.test(e.key) && q && q.picked == null && q.choices) {
      const i = Number(e.key) - 1;
      if (i < q.choices.length) {
        e.preventDefault();
        pick(i);
      }
    } else if (e.key === "Enter" && q?.picked != null && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      advance();
    }
  }
  addEventListener("keydown", onKey);

  intro();
  return () => {
    removeEventListener("keydown", onKey);
    watch?.disconnect();
    cancelAnimationFrame(refit);
    container.replaceChildren();
  };
}
