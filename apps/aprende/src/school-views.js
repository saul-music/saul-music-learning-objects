// Pantallas de la escuela (C77, O29): la portada (instrumento, rutas, clases y guías), la ficha de un instrumento sin rutas
// y Guías. Son públicas: se ven sin cuenta. Todo texto entra al DOM con nodos de texto (`el`), nunca con innerHTML: los datos
// de los guías vienen del sitio y se tratan como no confiables.
import { el, rich } from "@saul-music/lo-kit";
import { lessonFor, PATHS, pathFor } from "./lessons/index.js";
import { coverOf, OBJECTS } from "./objects.js";
import { pathSummary, recommendedLesson } from "./progress.js";
import { andList, cap, COURSES, courseOf, instrumentsLabel, orList, refOf, TEAM_EMAIL, teamMailto, whatsappHref } from "./school.js";

const link = (href, cls, ...children) => el("a", { href, class: cls }, ...children);
const tone = (school, g) => (g.team || school.coursesOf(g).length ? "acordia" : "guia");

/** La foto del guía en el arco de Acordia; el equipo, que no tiene perfil público, lleva una inicial. */
export function face(g, { big = false } = {}) {
  const cls = `ap-face${big ? " ap-face--big" : ""}`;
  return g.photo
    ? el("img", { class: cls, src: g.photo, alt: "", loading: "lazy", decoding: "async" })
    : el("span", { class: cls, "aria-hidden": "true" }, g.initials);
}

const direct = (guides) => el("p", { class: "ap-direct" },
  `La clase se acuerda y se paga directo con ${guides.length !== 1 ? "el guía" : guides[0].team ? "la persona del equipo que te la da" : guides[0].name}; Acordia no cobra ni participa.`);

const price = () => el("div", { class: "ap-price" }, el("span", {}, "Clases de teoría aplicada"), el("b", {}, "Consulta precio por interno"));

/** Cómo se escribe a un guía: el equipo por correo (E8) y cada guía externo por su WhatsApp. */
function contact(g, where, cls = "lo-btn lo-btn--ghost") {
  if (g.team) {
    return [
      el("a", { class: cls, href: teamMailto(where.course ?? null) }, "Escribir al equipo"),
      el("p", { class: "ap-note" }, `Por correo a ${TEAM_EMAIL}. Quién te toma las clases, el día, la hora y por dónde, lo acordamos contigo por chat o correo.`),
    ];
  }
  return el("a", { class: cls, href: whatsappHref(g, where), target: "_blank", rel: "noopener noreferrer", "aria-label": `Escribir a ${g.name} por WhatsApp` }, "Escribir por WhatsApp");
}

/** Tarjeta de un guía. En Guías lleva su presentación y lo que enseña; en la portada, solo cómo contactarlo. */
function guideCard(school, g, { course = null, ficha = null, full = false } = {}) {
  const fichas = school.fichasOf(g);
  return el("li", { class: "ap-guide", "data-course": tone(school, g), id: `guia-${g.id}` },
    face(g),
    el("h3", {}, g.name),
    el("p", { class: "ap-note" }, instrumentsLabel(g)),
    full && g.team ? el("p", { class: "ap-note" }, "Transcribe los temas de la Biblioteca y da las clases de guitarra y teclado de Acordia.") : "",
    full && g.bio ? el("p", { class: "ap-guide__bio" }, g.bio) : "",
    full && fichas.length ? fichas.map((f) => link(`#/ficha/${f.id}`, "ap-link", `Ficha: ${f.title} →`)) : "",
    price(),
    contact(g, { course, ficha }));
}

// --- portada

/** «¿Con qué instrumento quieres aprender?»: tres botones; elegir no pide cuenta y se recuerda en el dispositivo. */
export function pickerCard({ onPick, current = null, title = "¿Con qué instrumento quieres aprender?", lead }) {
  return el("section", { class: "ap-card ap-picker", "aria-labelledby": "h-instrumento" },
    el("h2", { class: "ap-h2", id: "h-instrumento" }, title),
    el("p", { class: "ap-sub" }, lead ?? "Las lecciones y los juegos se adaptan a tu instrumento. Tu avance es uno solo: si lo cambias, conservas lo que jugaste."),
    el("ul", { class: "ap-picker__list" }, COURSES.map((c) => el("li", {},
      el("button", { class: `ap-picker__btn${current === c.instrument ? " is-current" : ""}`, type: "button", "data-instrument": c.instrument, "aria-pressed": current === c.instrument ? "true" : "false", onclick: () => onPick(c.instrument) },
        el("b", {}, c.title), el("small", {}, c.hint))))));
}

function continueCard(progress, instrument) {
  const played = PATHS.reduce((n, p) => n + pathSummary(progress, p).played, 0);
  const path = PATHS.find((p) => recommendedLesson(progress, p));
  if (!played || !path) return "";
  const next = recommendedLesson(progress, path);
  const s = pathSummary(progress, path);
  const cover = coverOf(OBJECTS[next.oa], instrument);
  return el("section", { class: "ap-continue", "data-path": path.id, "aria-label": "Continúa donde quedaste" },
    cover ? el("img", { src: cover, alt: "" }) : el("span", { class: "ap-continue__img" }),
    el("div", {},
      el("p", { class: "ap-kicker" }, `Continúa · ${path.title} · lección ${path.lessons.indexOf(next) + 1}`),
      el("h2", {}, rich(lessonFor(next, instrument).title)),
      el("p", { class: "ap-note" }, `${s.played} de ${s.total} lecciones · ${s.stars} estrellas`)),
    link(`#/${path.id}/${next.id}`, "lo-btn lo-btn--game ap-go", "Continuar"));
}

/** Tarjeta de una ruta, con su texto para el instrumento elegido. */
function routeCard(ctx, raw) {
  const p = pathFor(raw, ctx.instrument);
  const s = pathSummary(ctx.progress, raw);
  const basicDone = pathSummary(ctx.progress, PATHS[0]).complete;
  const tag = !ctx.logged ? "Gratis con cuenta"
    : p.level === 1 ? (s.complete ? "Completado" : s.played ? "En curso" : "Empieza aquí")
      : (basicDone ? "Siguiente nivel" : "Después del Básico");
  return el("li", { class: "ap-path", "data-path": p.id },
    link(`#/${p.id}`, "ap-path__card",
      el("div", { class: "ap-path__top" }, el("span", { class: "ap-level", "aria-hidden": "true" }, String(p.level)), el("span", { class: "ap-path__tag" }, tag)),
      el("p", { class: "ap-kicker" }, `Nivel ${p.level}`),
      el("h2", {}, p.title), el("p", { class: "ap-path__blurb" }, p.blurb),
      el("ul", { class: "ap-chips" }, [`${p.lessons.length} lecciones`, ...(p.chips ?? [])].map((x) => el("li", {}, x))),
      el("p", { class: "ap-meta" }, ctx.logged ? `${s.played}/${s.total} lecciones jugadas · ${s.stars}/${s.maxStars} estrellas` : "Necesitas tu cuenta para jugar"),
      el("span", { class: "lo-btn lo-btn--game ap-go" }, !ctx.logged ? "Entrar para jugar" : s.played ? "Continuar" : "Empezar")));
}

/** Las clases del instrumento elegido, con sus guías publicados (sin guías, la portada no muestra este bloque). */
function classesSection(school, c) {
  const many = c.guides.length > 1;
  return el("section", { class: "ap-section", "data-course": "acordia", "aria-labelledby": "h-clases" },
    el("h2", { class: "ap-h2", id: "h-clases" }, `Profundiza con ${many ? "un guía" : refOf(c.guides[0])}`),
    el("p", { class: "ap-sub" }, `Clases de teoría musical aplicada ${c.al}. ${cap(andList(c.guides.map((g) => g.short)))} ${many ? "profundizan" : "profundiza"} en todos los conceptos de las rutas y ${many ? "van" : "va"} más allá, con ${c.el} en la mano.`),
    el("ol", { class: "ap-flow" },
      el("li", {}, el("span", {}, "1"), el("div", {}, el("b", {}, "Juegas"), el("small", {}, "Las rutas, gratis con tu cuenta."))),
      el("li", {}, el("span", {}, "2"), el("div", {}, el("b", {}, "Profundizas"), el("small", {}, `Con un guía, en clases ${c.al}.`))),
      el("li", {}, el("span", {}, "3"), el("div", {}, el("b", {}, "Tocas"), el("small", {}, "Los temas de la Biblioteca, entendiendo lo que suena.")))),
    el("ul", { class: "ap-guides" }, c.guides.map((g) => guideCard(school, g, { course: c }))),
    direct(c.guides));
}

function fichaCard(f) {
  const one = f.guides.length === 1 ? f.guides[0] : null;
  return el("li", { class: "ap-path", "data-course": "guia" },
    link(`#/ficha/${f.id}`, "ap-path__card",
      el("div", { class: "ap-path__top" }, el("span", { class: "ap-faces" }, f.guides.map((g) => face(g))), el("span", { class: "ap-path__tag" }, "Con su guía")),
      el("p", { class: "ap-kicker" }, f.title),
      el("h2", {}, one ? `${f.title} con ${one.name}` : f.title),
      el("p", {}, `Teoría musical aplicada ${f.al}: ${one ? `${one.short} profundiza` : "sus guías profundizan"} en los conceptos de los juegos y ${one ? "va" : "van"} más allá.`),
      el("ul", { class: "ap-chips" }, el("li", {}, "Consulta precio por interno")),
      el("span", { class: "lo-btn lo-btn--game ap-go ap-go-alt" }, "Ver ficha")));
}

/**
 * La portada. Sin instrumento elegido, lo primero es elegirlo; con él, las rutas en su versión para ese instrumento, sus
 * clases (si tiene guías publicados), las fichas y los guías. Los juegos se juegan solo dentro de las rutas, con cuenta;
 * el playground no se publica (O31).
 * ctx: { school, logged, progress, instrument, picking, onPick, onChange }
 */
export function homeView(ctx) {
  const { school, instrument } = ctx;
  const c = instrument ? courseOf(instrument) : null;
  const classes = c ? school.course(c.id) : null;
  return [
    el("header", { class: "ap-hero" },
      el("p", { class: "ap-kicker" }, "Acordia Aprende"),
      el("h1", {}, "La escuela de Acordia"),
      el("p", { class: "ap-lead" }, "Teoría musical aplicada a tu instrumento: rutas con un juego en cada lección, gratis con tu cuenta, y guías que profundizan contigo en todo lo que ves en los juegos, y más allá.")),
    !c || ctx.picking
      ? pickerCard({ onPick: ctx.onPick, current: instrument })
      : el("div", { class: "ap-mine" },
        el("p", {}, "Tu instrumento: ", el("b", {}, c.title)),
        el("button", { class: "ap-link ap-link--btn", type: "button", onclick: ctx.onChange }, "cambiar")),
    c && ctx.logged ? continueCard(ctx.progress, instrument) : "",
    c ? el("section", { class: "ap-section", "aria-labelledby": "h-rutas" },
      el("h2", { class: "ap-h2", id: "h-rutas" }, `Rutas de ${c.lower}`),
      el("ul", { class: "ap-paths" }, PATHS.map((p) => routeCard(ctx, p)))) : "",
    classes ? classesSection(school, classes) : "",
    school.fichas.length ? el("section", { class: "ap-section", "aria-labelledby": "h-mas" },
      el("h2", { class: "ap-h2", id: "h-mas" }, "Más instrumentos, con su guía"),
      el("ul", { class: "ap-paths" }, school.fichas.map(fichaCard))) : "",
    el("section", { class: "ap-section", "aria-labelledby": "h-guias" },
      el("div", { class: "ap-sechead" }, el("h2", { class: "ap-h2", id: "h-guias" }, "Guías"), link("#/guias", "ap-link", "Ver todos →")),
      el("ul", { class: "ap-strip" }, school.guides.map((g) => el("li", { "data-course": tone(school, g) },
        link(`#/guias/${g.id}`, "", face(g), el("span", {}, g.name), el("small", {}, instrumentsLabel(g))))))),
  ];
}

// --- la ficha de un instrumento sin rutas (saxo)

export function fichaView(ctx, f) {
  const one = f.guides.length === 1 ? f.guides[0] : null;
  const school = ctx.school;
  const coursesLine = el("section", { class: "ap-card", "data-course": "acordia" },
    el("h2", { class: "ap-h2" }, "¿Quieres partir por tu cuenta?"),
    el("p", { class: "ap-sub" }, `Los conceptos que ${one ? one.short : "sus guías"} ${one ? "profundiza" : "profundizan"} están en las rutas de Acordia Aprende, en ${orList(COURSES.map((c) => c.lower))}: lecciones cortas con un juego cada una, gratis con tu cuenta.`),
    el("div", { class: "ap-row" }, link("#/", "ap-link", "Ver las rutas →")));
  if (!one) {
    return [
      link("#/", "ap-back", "← Escuela"),
      el("header", { class: "ap-hero", "data-course": "guia" },
        el("p", { class: "ap-kicker" }, `Clases · ${f.title}`),
        el("h1", {}, f.title),
        el("p", { class: "ap-lead" }, `Clases de teoría musical aplicada ${f.al}. Sus guías profundizan en todos los conceptos de los juegos de Acordia Aprende y van más allá, con ${f.el} en la mano.`)),
      el("ul", { class: "ap-guides" }, f.guides.map((g) => guideCard(school, g, { ficha: f, full: true }))),
      direct(f.guides),
      coursesLine,
    ];
  }
  return [
    link("#/", "ap-back", "← Escuela"),
    el("section", { class: "ap-ficha", "data-course": "guia" },
      face(one, { big: true }),
      el("header", { class: "ap-hero" },
        el("p", { class: "ap-kicker" }, `Clases · ${f.title}`),
        el("h1", {}, `${f.title} con ${one.name}`),
        el("p", { class: "ap-lead" }, `Clases de teoría musical aplicada ${f.al}. ${one.short} profundiza en todos los conceptos de los juegos de Acordia Aprende y va más allá, con ${f.el} en la mano.`),
        el("p", { class: "ap-note" }, `El precio, el horario y la modalidad los conversas directo con ${one.short}.`),
        el("div", { class: "ap-price" }, el("span", {}, "Precio"), el("b", {}, "Consulta precio por interno")),
        contact(one, { ficha: f }, "lo-btn lo-btn--game"))),
    direct(f.guides),
    el("section", { class: "ap-card" }, el("h2", { class: "ap-h2" }, `Sobre ${one.short}`), el("p", { class: "ap-guide__bio" }, one.bio)),
    coursesLine,
  ];
}

// --- Guías

export function guidesView(ctx) {
  const { school } = ctx;
  return [
    el("header", { class: "ap-hero" },
      el("p", { class: "ap-kicker" }, "Guías"),
      el("h1", {}, "Quienes enseñan en Acordia"),
      el("p", { class: "ap-lead" }, "Dan clases de teoría musical aplicada a su instrumento: profundizan en todos los conceptos de los juegos y van más allá."),
      el("p", { class: "ap-note" }, "Cada guía fija su precio y acuerda sus clases contigo, directo. Acordia no cobra ni participa en las clases.")),
    el("ul", { class: "ap-guides" }, school.guides.map((g) => guideCard(school, g, { full: true }))),
  ];
}
