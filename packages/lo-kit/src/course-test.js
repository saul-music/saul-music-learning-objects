// La prueba de curso (O58, C101): encadena los juegos de un curso en una sola partida, con 2 preguntas de cada uno. Cada juego
// se monta con su propio `mount` (así conserva su estilo y su instrumento) en el mismo contenedor, y toma la partida de `COURSE`.
import { el } from "./dom.js";
import { createRun } from "./score.js";
import { createShell, exitButton, rich, starIcon } from "./quiz.js";
import { forTest, passMark, PER_LESSON, pickTestQuestion, scoreByLesson, slotsOf, TEST_STAGES } from "./test-mode.js";

/** Donde el contenedor lleva la partida del curso. `Symbol.for`: vale también si hubiera dos copias de lo-kit en la página. */
export const COURSE = Symbol.for("acordia.lo-course");

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * @param {HTMLElement} container  acepta `data-lo-fit` y `data-lo-exit`, como un juego (C88)
 * @param {object} o
 * @param {string} o.title  el curso: «Básico»
 * @param {{ id: string, title: string, mount: Function, ctx: object, stars?: number|null }[]} o.lessons  las lecciones en orden.
 *   `ctx` es lo que recibe el `mount` del juego ({ sampler, sfx, metadata, instrument }). `stars`: `null` si la lección ya se
 *   jugó (conserva las suyas) o las que lleva ganadas en la prueba (0 si ninguna); solo cambia lo que cuenta el resultado.
 * Avisa con `lo:course-result` al terminar: `{ correct, rounds, pass, passed, lessons: { id: 0 a 2 } }`; con `lo:exit` si sale.
 * @returns {() => void} desmonta la prueba
 */
export function mountCourseTest(container, { title, lessons }) {
  const rounds = lessons.length * PER_LESSON;
  const run = createRun(rounds);
  const stars = new Map(lessons.map((l) => [l.id, l.stars ?? null]));
  const exitLabel = container.dataset?.loExit;
  const className = `lo-quiz lo-course${container.hasAttribute?.("data-lo-fit") ? " lo-game--fit" : ""}`;
  let unmount = null;

  function clear() {
    unmount?.();
    unmount = null;
    delete container[COURSE];
  }

  /** Una pantalla propia (portada o resultado): los juegos no están montados. */
  function own(name) {
    clear();
    const { root, screen } = createShell(container, className);
    screen.dataset.view = name;
    const exit = exitLabel && el("div", { class: "lo-exit-row" },
      exitButton({ label: exitLabel, go: () => root.dispatchEvent(new CustomEvent("lo:exit", { bubbles: true })) }));
    return { root, screen, exit: exit || "" };
  }

  function intro() {
    const { screen, exit } = own("intro");
    screen.replaceChildren(el("div", { class: "lo-intro lo-intro--test" }, exit,
      el("p", { class: "lo-kicker" }, "Prueba de curso"),
      el("h2", {}, title),
      el("p", { class: "lo-lead" }, `${rounds} preguntas, ${PER_LESSON} de cada lección. Se aprueba con ${passMark(rounds)} aciertos.`),
      el("ul", { class: "lo-test-rules" },
        el("li", {}, "Sin tiempo: tómate el que necesites."),
        el("li", {}, "Algunas preguntas se responden escuchando: ten el sonido encendido."),
        el("li", {}, "Las explicaciones llegan al final."),
        el("li", {}, "Si sales antes de terminar, el intento no se guarda.")),
      el("button", { class: "lo-btn lo-btn--play", type: "button", onclick: start }, el("span", { class: "lo-btn--play__icon", "aria-hidden": "true" }, "▶"), "Empezar la prueba")));
  }

  function start() {
    run.reset();
    for (const { ctx } of lessons) ctx.sfx?.unlock();
    play(0);
  }

  /** Monta el juego de la lección `i` para que ponga sus preguntas. */
  function play(i) {
    clear();
    const lesson = lessons[i];
    const slots = slotsOf(lesson.ctx.metadata.test);
    const seen = new Set();
    let asked = 0;
    container[COURSE] = {
      run,
      draw: (make) => forTest(pickTestQuestion({ make, rng: Math.random, at: TEST_STAGES[asked++], slots, seen }).q),
      done: () => asked === PER_LESSON,
      next: () => (i + 1 < lessons.length ? play(i + 1) : results()),
    };
    unmount = lesson.mount(container, lesson.ctx);
  }

  function results() {
    const { root, screen, exit } = own("results");
    const byLesson = scoreByLesson(lessons.map((l) => l.id), run.results);
    const pass = passMark(rounds);
    const passed = run.score >= pass;
    let gained = 0;
    const rows = lessons.map((l) => {
      const right = byLesson[l.id];
      const before = stars.get(l.id);
      const more = before === null ? 0 : Math.max(0, right - before);
      if (more) stars.set(l.id, right);
      gained += more;
      return el("li", { class: "lo-course__row" },
        el("span", { class: "lo-course__name" }, rich(l.title)),
        more ? el("span", { class: "lo-course__stars", "aria-label": `Ganaste ${plural(more, "estrella", "estrellas")}` }, "+", String(more), starIcon(true)) : "",
        el("span", { class: "lo-course__marks", role: "img", "aria-label": `${right} de ${PER_LESSON}` },
          Array.from({ length: PER_LESSON }, (_, k) => el("i", { class: k < right ? "is-on" : "" }))));
    });
    screen.replaceChildren(el("div", { class: `lo-results lo-results--test ${passed ? "is-passed" : "is-failed"}` }, exit,
      el("p", { class: "lo-kicker" }, `Prueba de curso · ${title}`),
      el("h2", {}, passed ? "¡Aprobada!" : "Todavía no alcanza"),
      el("div", { class: "lo-results__score" }, el("b", { class: "lo-results__points" }, `${run.score}/${rounds}`), el("span", {}, "aciertos")),
      el("p", { class: "lo-results__best" }, passed ? `Necesitabas ${pass}.` : `Se aprueba con ${pass}. Repasa y vuelve a rendirla cuando quieras.`),
      gained ? el("p", { class: "lo-course__gained" }, `Ganaste ${plural(gained, "estrella", "estrellas")} en lecciones que no has jugado.`) : "",
      el("ul", { class: "lo-course__list", "aria-label": "Aciertos por lección" }, rows),
      el("div", { class: "lo-actions lo-actions--center" },
        el("button", { class: "lo-btn lo-btn--ghost", type: "button", onclick: start }, "↻ Rendirla otra vez")),
      run.misses.length
        ? el("details", { class: "lo-results__review", open: "" },
          el("summary", {}, `Para repasar (${run.misses.length})`),
          el("ul", {}, run.misses.map((m) => el("li", {}, rich(m)))))
        : el("p", { class: "lo-results__perfect" }, "Sin errores.")));
    root.dispatchEvent(new CustomEvent("lo:course-result", { bubbles: true, detail: { correct: run.score, rounds, pass, passed, lessons: byLesson } }));
  }

  intro();
  return () => {
    clear();
    container.replaceChildren();
  };
}
