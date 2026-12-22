// Juego de alternativas: el OA solo aporta las preguntas (y, si quiere, un ejemplo para la intro). Una pregunta también puede
// responderse tocando una figura (un mástil, un teclado) en vez de elegir una alternativa (O37).
// El kit pone el juego: título, cuenta regresiva, marcador, cronómetro, efectos y resultados.
import { el } from "./dom.js";
import { fitScreen } from "./fit.js";
import { renderIntro } from "./intro.js";
import { chordLabel, noteLabel } from "./notes.js";
import { celebrate, centerOnPhone, countdown, createRun, createShell, exitButton, feedback, hud, questionCard, renderResults, rich } from "./quiz.js";
import { loadBest, saveResult } from "./score.js";
import { passMark, pickTestQuestion, slotsOf, TEST_ROUNDS } from "./test-mode.js";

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
 * - `data-lo-test`: el juego se rinde como **prueba** (C95): las 10 preguntas de la receta de `metadata.test`, sin repetir, sin
 *   pistas de sonido, bono ni combo; tras cada respuesta solo dice si acertó, y las explicaciones llegan al final. No guarda
 *   récord ni estrellas y avisa con `lo:test-result` (`{ correct, rounds, pass, passed, answers }`), nunca con `lo:result`.
 */
export function mountChoiceQuiz(container, { metadata, sampler, sfx, cover, next, makeQuestion, demo, rounds = 10, className = "" }) {
  const fit = container.hasAttribute?.("data-lo-fit") ?? false;
  const exitLabel = container.dataset?.loExit;
  const test = container.hasAttribute?.("data-lo-test") ?? false;
  if (test) rounds = TEST_ROUNDS;
  const { root, screen } = createShell(container, `lo-quiz ${className}${fit ? " lo-game--fit" : ""}${test ? " lo-quiz--test" : ""}`, sampler);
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
    if (test) return renderTestIntro(screen, { metadata, rounds, onStart: start, exit });
    renderIntro(screen, { metadata, rounds, cover, best: loadBest(metadata.id), demo: demo?.({ sampler }), onStart: start, exit });
  }

  const slots = test ? slotsOf(metadata.test) : [];
  const seen = new Set();

  async function start() {
    sfx?.unlock();
    sampler?.preload();
    run.reset();
    if (test) {
      slotsOf(metadata.test).forEach((s, i) => { slots[i].left = s.left; });
      seen.clear();
    } else {
      view("countdown");
      screen.replaceChildren();
      await countdown(root, sfx);
    }
    playing = true;
    nextQuestion();
  }

  /** La pregunta de la prueba: sin pistas de sonido, y sin repetir lo ya visto en la partida. */
  function testQuestion(at) {
    const draw = slots.length
      ? pickTestQuestion({ make: makeQuestion, rng: Math.random, at, slots, seen }).q
      : makeQuestion(Math.random, at);
    return { ...draw, onShow: undefined, onAnswer: undefined, replay: undefined, extras: undefined };
  }

  function nextQuestion() {
    run.round += 1;
    const at = { round: run.round, rounds };
    q = test ? testQuestion(at) : makeQuestion(Math.random, at);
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
    const result = run.record(i === q.correct, missOf(q, `${q.ask} → ${textOf(q.choices[q.correct])}`));
    q.onAnswer?.(sampler, result.ok);
    render({ ...result, chosen: i });
  }

  /** Respuesta de una pregunta que se responde tocando su figura (`answerOn`). */
  function answerWith(ok, { text, anchor } = {}) {
    if (!playing || q.picked != null) return;
    q.picked = ok ? "ok" : "miss";
    const result = run.record(Boolean(ok), missOf(q, q.ask));
    q.onAnswer?.(sampler, result.ok);
    render({ ...result, text, anchor });
  }

  /** Línea del repaso si se falla; en la prueba lleva también la explicación, que no se mostró al responder. */
  function missOf(question, plain) {
    const line = question.recap ?? plain;
    return test && question.explain && !line.includes(question.explain) ? `${line} ${question.explain}` : line;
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
    // En la prueba la figura no se dibuja «respondida»: no muestra dónde estaba la nota; queda bloqueada.
    const touch = typeof q.answerOn === "function"
      ? el("div", { class: `lo-panel lo-panel--answer${entering ? " is-entering" : ""}${test && result ? " is-locked" : ""}` },
        q.answerOn({ answer: answerWith, answered: test ? false : Boolean(result) }))
      : null;
    const figures = !touch && q.choices.some((c) => typeof c !== "string" && c.figure);
    const tiles = touch ?? el("div", { class: `lo-tiles${figures ? " lo-tiles--figures" : ""} n${q.choices.length}`, role: "group", "aria-label": "Alternativas" },
      q.choices.map((c, i) => {
        let cls = "lo-tile";
        if (result && test) {
          // Solo se dice si acertó: la alternativa correcta no se revela.
          cls += i === result.chosen ? (result.ok ? " is-win" : " is-lose") : " is-dim";
        } else if (result) {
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
    if (result && test) text = result.ok ? "Correcto." : "Incorrecto.";
    else if (result) text = result.text ?? (result.ok ? q.explain : `Era ${textOf(q.choices[q.correct])}. ${q.explain}`);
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
      hud(run, { sfx, answered: Boolean(result), gained: test ? 0 : result?.gained ?? 0, timer: !test, exit }),
      questionCard({ ...q, big: bigOf(), bigClass: q.bigKind && q.bigKind !== "text" ? "is-music" : "", entering }),
      stage,
      bar,
    );
    if (fit) fitScreen(root, screen);
    if (result && !test) {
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
    if (test) return renderTestResults(screen, run, { onRestart: start, onBack: intro, exit });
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

/** Portada de la prueba: qué es, cuánto pide y que no hay pistas. */
function renderTestIntro(screen, { metadata, rounds, onStart, exit }) {
  screen.replaceChildren(el("div", { class: "lo-intro lo-intro--test" },
    exit ? el("div", { class: "lo-exit-row" }, exitButton(exit)) : "",
    el("p", { class: "lo-kicker" }, "Prueba de la lección"),
    el("h2", {}, rich(metadata.general.title)),
    el("p", { class: "lo-lead" }, `${rounds} preguntas. Con ${passMark(rounds)} aciertos la lección queda homologada.`),
    el("ul", { class: "lo-test-rules" },
      el("li", {}, "Sin pistas de sonido ni tiempo: tómate el que necesites."),
      el("li", {}, "Después de cada respuesta solo sabrás si acertaste; las explicaciones llegan al final."),
      el("li", {}, "Puedes intentarlo las veces que quieras: tu guía ve cuántos intentos haces.")),
    el("button", { class: "lo-btn lo-btn--play", onclick: onStart }, el("span", { class: "lo-btn--play__icon", "aria-hidden": "true" }, "▶"), "Empezar la prueba")));
}

/** Resultado de la prueba: aciertos, si se aprobó y el repaso con las explicaciones. Avisa con `lo:test-result`. */
function renderTestResults(screen, run, { onRestart, onBack, exit }) {
  const pass = passMark(run.rounds);
  const passed = run.score >= pass;
  screen.dispatchEvent(new CustomEvent("lo:test-result", {
    bubbles: true,
    detail: { correct: run.score, rounds: run.rounds, pass, passed, answers: [...run.results] },
  }));
  const misses = run.misses.length
    ? el("details", { class: "lo-results__review", open: "" },
      el("summary", {}, `Para repasar (${run.misses.length})`),
      el("ul", {}, run.misses.map((m) => el("li", {}, rich(m)))))
    : el("p", { class: "lo-results__perfect" }, "Sin errores.");
  screen.replaceChildren(el("div", { class: `lo-results lo-results--test ${passed ? "is-passed" : "is-failed"}` },
    exit ? el("div", { class: "lo-exit-row" }, exitButton(exit)) : "",
    el("p", { class: "lo-kicker" }, "Resultado de la prueba"),
    el("h2", {}, passed ? "Lección homologada" : "Aún no alcanza"),
    el("div", { class: "lo-results__score" }, el("b", { class: "lo-results__points" }, `${run.score}/${run.rounds}`), el("span", {}, "aciertos")),
    el("p", { class: "lo-results__best" }, passed ? `Necesitabas ${pass}.` : `Necesitas ${pass} para homologar. Repasa y vuelve a intentarlo.`),
    misses,
    el("div", { class: "lo-actions lo-actions--center" },
      el("button", { class: "lo-btn lo-btn--game", onclick: onRestart }, "↻ Intentar otra vez"),
      el("button", { class: "lo-btn lo-btn--ghost", onclick: onBack }, "Volver al inicio"))));
}
