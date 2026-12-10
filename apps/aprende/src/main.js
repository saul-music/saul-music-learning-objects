// Acordia Aprende (C44, C77, O29): la escuela de Acordia. La portada, las fichas y Guías son públicas; las rutas y sus
// lecciones piden cuenta (reemplaza en parte O25). Lo primero es elegir el instrumento (O30): las lecciones, los juegos y el
// sonido se adaptan a él, y se recuerda en el dispositivo. La sesión y el consentimiento los gestiona la página de entrada
// del sitio; aquí se lee la sesión y se guarda el avance por `/api/me/progress` (S103), uno solo para los tres instrumentos.
// Sin la marca de sesión no se carga Firebase: quien no tiene cuenta no hace ninguna llamada a Google (S105).
import "@saul-music/theme/acordia.css";
import "@saul-music/theme/base.css";
import "@saul-music/lo-kit/kit.css";
import "./aprende.css";
import { createInstrumentSound, createSfx, enableAudioDebug, installGestureUnlock, mountAudioDebugPanel, onAudioStuck, resumeAudio } from "@saul-music/audio";
import { shapeMidis } from "@saul-music/lo-chord-shapes";
import { closeVoicing, el, gameInstrument, INSTRUMENT_IDS, INSTRUMENT_LABEL, rich } from "@saul-music/lo-kit";
import { ApiError, createApi } from "./api.js";
import { createAuth } from "./auth.js";
import { backdrop } from "./backdrop.js";
import { loadGuides } from "./guides.js";
import { previewApi, previewGuides } from "./preview.js";
import { lessonById, lessonFor, pathById, pathFor } from "./lessons/index.js";
import { coverOf, OBJECTS } from "./objects.js";
import { lessonMinutes, nextLesson, pathSummary, recommendedLesson, resultOf, withResult } from "./progress.js";
import { needsAccount, parseRoute, tabOf } from "./routes.js";
import { buildSchool } from "./school.js";
import { fichaView, guidesView, homeView, pickerCard } from "./school-views.js";
import { messageView, slideCard, stars } from "./views.js";

const app = document.getElementById("app");
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY ?? "";
// La dirección de retorno va codificada: un `#` sin codificar sería el fragmento de esta URL y no parte de `volver`.
const LOGIN = (hash = location.hash) => `/entrar.html?volver=${encodeURIComponent(`/aprende/${hash}`).replace(/%2F/g, "/")}`;

// Un sonido por instrumento (piano en teclado; bajo eléctrico en el bajo, con la guitarra para los acordes). Se crea al
// usarlo y sus muestras se bajan al primer sonido: cada persona baja solo las de su instrumento.
const sounds = {};
const soundOf = (instrument) => (sounds[instrument] ??= createInstrumentSound(instrument, { baseUrl: `${import.meta.env.BASE_URL}samples` }));
const sfx = createSfx();
// Diagnóstico de audio (O26): solo con ?debug=audio; sin él no se instala nada.
enableAudioDebug();
installGestureUnlock(document);
mountAudioDebugPanel({
  extraTests: [
    { label: "Instrumento (A)", run: () => { resumeAudio(); soundOf(state.instrument ?? "guitar").play(57); } },
    { label: "Efecto", run: () => { resumeAudio(); sfx.unlock(); sfx.correct(2); } },
  ],
});

// O28: si el audio se detuvo y no se pudo recuperar (iOS tras volver de otra app), un aviso discreto en vez de un juego mudo.
const audioNotice = el("div", { class: "ap-audio-notice", role: "status" },
  el("span", {}, "El sonido se detuvo. Cierra esta pestaña y ábrela de nuevo."),
  el("button", { class: "lo-btn lo-btn--ghost lo-btn--sm", type: "button", onclick: () => { audioNotice.hidden = true; } }, "Entendido"));
audioNotice.hidden = true;
document.body.append(audioNotice);
onAudioStuck((isStuck) => { audioNotice.hidden = !isStuck; });

// session: "anon" (sin sesión), "user", "consent" (falta aceptar el aviso vigente), "relogin" (el sitio no reconoció la
// sesión), "error" (no se pudo consultar) o "unavailable" (copia sin inicio de sesión configurado).
const INSTRUMENT_KEY = "aprende-instrumento"; // el instrumento elegido (O30), en este dispositivo: «guitar», «keyboard» o «bass»
const storedInstrument = () => { try { const v = localStorage.getItem(INSTRUMENT_KEY); return INSTRUMENT_IDS.includes(v) ? v : null; } catch { return null; } };
const state = { api: null, auth: null, progress: {}, session: "anon", school: buildSchool([]), instrument: storedInstrument(), picking: false };
let unmount = null;
const SESSION_HINT = "acordia-session"; // «hay una sesión» (S105): la escriben la página de entrada y Aprende, sin datos personales
const hasSessionHint = () => { try { return localStorage.getItem(SESSION_HINT) === "1"; } catch { return false; } };
const logged = () => state.session === "user";
const inst = () => state.instrument ?? "guitar";

/** Elegir o cambiar el instrumento: se guarda en el dispositivo y la pantalla se vuelve a armar con él. */
function pickInstrument(id) {
  state.instrument = id;
  state.picking = false;
  try { localStorage.setItem(INSTRUMENT_KEY, id); } catch { /* sin almacenamiento: vale hasta cerrar la pestaña */ }
  route();
}

// --- tema
const themeBtn = document.getElementById("ap-theme");
themeBtn.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "light";
  document.documentElement.dataset.theme = dark ? "light" : "dark";
  themeBtn.textContent = dark ? "Noche" : "Marfil";
});

const show = (...nodes) => app.replaceChildren(...nodes);
const link = (href, cls, ...children) => el("a", { href, class: cls }, ...children);

// --- una ruta: el mapa de lecciones, con sus títulos y textos para el instrumento elegido
function pathView(raw) {
  const path = pathFor(raw, inst());
  const s = pathSummary(state.progress, raw);
  const next = recommendedLesson(state.progress, raw);
  show(
    link("#/", "ap-back", "← Escuela"),
    el("header", { class: "ap-hero" },
      el("div", { class: "ap-hero__level" },
        el("span", { class: "ap-level", "aria-hidden": "true" }, String(path.level)),
        el("p", { class: "ap-kicker" }, `Nivel ${path.level} · ${INSTRUMENT_LABEL[inst()]}`),
        el("ul", { class: "ap-chips" }, (path.chips ?? []).map((c) => el("li", {}, c)))),
      el("h1", {}, path.title),
      el("p", { class: "ap-lead" }, path.blurb),
      el("p", { class: "ap-total" }, s.total ? `${s.played}/${s.total} lecciones · ${s.stars}/${s.maxStars} estrellas · ${s.points} puntos` : `${path.lessons.length} lecciones de lectura`)),
    el("div", { class: "ap-stage" },
      backdrop(path.id),
    el("ol", { class: "ap-map" },
      path.lessons.map((raw, i) => {
        const l = lessonFor(raw, inst());
        const best = resultOf(state.progress, path.id, l.id);
        const oa = OBJECTS[l.oa];
        const href = `#/${path.id}/${l.id}`;
        const isNext = Boolean(oa) && next?.id === l.id;
        return el("li", { class: `ap-step ${i % 2 ? "is-right" : "is-left"}${best ? " is-played" : ""}${isNext ? " is-next" : ""}`, style: `--i:${i}` },
          link(href, "ap-step__card",
            el("p", { class: "ap-step__kicker" }, `Lección ${i + 1}`),
            el("h2", {}, rich(l.title)),
            el("p", { class: "ap-step__desc" }, rich(l.summary)),
            oa ? el("p", { class: "ap-step__meta" }, best ? [stars(best.stars), `${best.points} pts`] : "Sin jugar") : "",
            el("p", { class: "ap-meta" }, `⏱ ${lessonMinutes(l, oa?.metadata.educational.typicalLearningTime)} min · ${l.slides.length} diapositivas${oa ? " y un juego" : ""}`),
            isNext ? el("span", { class: "ap-step__badge" }, best ? "" : "¡Sigue aquí!") : ""),
          el("a", { href, class: "ap-step__node", tabindex: "-1", "aria-hidden": "true" },
            el("span", { class: `ap-step__disc${oa ? "" : " is-badge"}` }, oa?.cover ? el("img", { src: coverOf(oa, inst()), alt: "", loading: "lazy" }) : el("span", { class: "ap-step__badgeText" }, l.badge ?? "♪")),
            el("span", { class: "ap-step__num" }, String(i + 1))),
          el("span", { class: "ap-step__spacer" }));
      }))));
}

// --- una lección: diapositivas y, al final, el juego, en el instrumento elegido
function lessonView(path, raw, startAt = 0) {
  const instrument = inst();
  const lesson = lessonFor(raw, instrument);
  const sound = soundOf(instrument);
  const oa = OBJECTS[lesson.oa];
  const n = lesson.slides.length;
  const steps = oa ? n + 1 : n; // con juego, el último paso es el juego; sin él, la lección termina en la última diapositiva
  let at = Math.min(Math.max(0, startAt), steps - 1);
  const eyebrow = `Lección ${path.lessons.indexOf(raw) + 1} · ${lesson.title}`;
  // «Continuar» (C30): al abrir una lección se anota; si falla, no importa (no hay que molestar a nadie por esto).
  state.api?.saveContinue({ lesson: { path: path.id, lesson: lesson.id } }).catch(() => {});
  const host = el("div", { class: "ap-lesson-host" });
  let gameUnmount = null;
  show(link(`#/${path.id}`, "ap-back", `← ${path.title}`), host);

  const dots = () => el("ol", { class: "ap-dots", "aria-label": "Progreso de la lección" },
    Array.from({ length: steps }, (_, i) => el("li", { class: `${i < at ? "is-done" : ""}${i === at ? " is-here" : ""}`, "aria-current": i === at ? "step" : null }, el("span", { class: "ap-sr" }, i === n ? "Juego" : `Diapositiva ${i + 1}`))));

  // Lo que se oye es lo que se ve: en el teclado, un diagrama de guitarra suena en la posición cerrada que se dibuja.
  const voiced = (shape) => (instrument === "keyboard" ? closeVoicing(shapeMidis(shape)) : shapeMidis(shape));
  const listen = ({ notes, shapes, chords, gap }) => {
    resumeAudio();
    sound.preload();
    if (shapes) shapes.forEach((shape, i) => sound.chord(voiced(shape), { delay: i * (gap ?? 1.4), strum: 0.045 }));
    else if (chords) chords.forEach((c, i) => sound.chord(c, { delay: i * (gap ?? 1.4) }));
    else sound.sequence(notes, { gap: gap ?? 0.45 });
  };

  function slides() {
    gameUnmount?.();
    gameUnmount = null;
    const last = at === n - 1;
    host.replaceChildren(
      dots(),
      slideCard(lesson.slides[at], { eyebrow, onListen: listen, instrument }),
      el("div", { class: "ap-nav-row" },
        el("button", { class: "lo-btn lo-btn--ghost", type: "button", disabled: at === 0 ? "" : null, onclick: () => go(at - 1) }, "← Anterior"),
        el("button", { class: "lo-btn lo-btn--game", type: "button", onclick: () => (last && !oa ? finish() : go(at + 1)) }, last ? (oa ? "¡A jugar! ▶" : "Terminar lección ✓") : "Siguiente →")));
  }

  function game() {
    const status = el("p", { class: "ap-save", role: "status" });
    const stage = el("div");
    host.replaceChildren(
      dots(),
      el("button", { class: "ap-back ap-back--btn", type: "button", onclick: () => go(n - 1) }, "← Volver a la lección"),
      stage,
      status);
    const after = nextLesson(path, lesson.id);
    stage.addEventListener("lo:result", async (event) => {
      const { points, stars: got } = event.detail;
      status.textContent = "Guardando tu avance…";
      try {
        const saved = await state.api.saveResult({ path: path.id, lesson: lesson.id, points, stars: got });
        state.progress = withResult(state.progress, path.id, lesson.id, saved);
        status.textContent = `Avance guardado: tu mejor resultado en esta lección es ${saved.points} puntos y ${saved.stars} de 3 estrellas.`;
      } catch (error) {
        status.textContent = error instanceof ApiError && error.status === 403
          ? "Tu consentimiento no está al día: entra de nuevo desde Mi cuenta para guardar tu avance."
          : "No pudimos guardar tu avance (revisa tu conexión). Este resultado no quedó guardado.";
      }
    });
    gameUnmount?.();
    const playing = gameInstrument(oa.metadata, instrument);
    gameUnmount = oa.module.mount(stage, {
      sampler: soundOf(playing),
      sfx,
      metadata: oa.metadata,
      cover: coverOf(oa, playing),
      instrument: playing,
      next: after ? { title: lessonFor(after, instrument).title, go: () => { location.hash = `#/${path.id}/${after.id}`; } } : null,
    });
  }

  // Lección de solo lectura: al terminar pasa a la siguiente (o vuelve al camino si era la última).
  function finish() {
    const after = nextLesson(path, lesson.id);
    location.hash = after ? `#/${path.id}/${after.id}` : `#/${path.id}`;
  }

  function go(i, { focus = true } = {}) {
    at = Math.min(Math.max(0, i), steps - 1);
    scrollTo(0, 0);
    oa && at === n ? game() : slides();
    // El foco pasa al título de la diapositiva (o al del juego) para quien navega con teclado o lector de pantalla;
    // al abrir la lección no, para no quitarle el foco al enlace con el que llegó.
    if (focus) host.querySelector(".ap-slide h2, .lo-intro h2")?.focus({ preventScroll: true });
  }

  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (oa && at === n) || e.target instanceof HTMLButtonElement) return;
    if (e.key === "ArrowRight") go(Math.min(at + 1, steps - 1));
    else if (e.key === "ArrowLeft") go(at - 1);
  };
  addEventListener("keydown", onKey);
  // Al salir de la lección (otra ruta de la barra de direcciones) se apaga el juego y las flechas del teclado.
  unmount = () => {
    gameUnmount?.();
    removeEventListener("keydown", onKey);
  };
  go(at, { focus: false });
}

// --- la cabecera: pestañas de la escuela y «Entrar» o «Mi cuenta»
function header(route) {
  const tab = tabOf(route);
  document.querySelectorAll("#ap-tabs [data-tab]").forEach((a) => (a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  const login = document.getElementById("ap-login");
  login.hidden = state.session !== "anon";
  login.href = LOGIN();
  document.getElementById("ap-account").hidden = state.session === "anon" || state.session === "unavailable";
}

// Una ruta o una lección, que piden cuenta.
function lessonsRoute(route) {
  const path = pathById(route.path);
  if (!path) return show(messageView({ title: "No encontramos esa ruta", text: "Puede que aún no exista.", action: { href: "#/", label: "Ir a la escuela" } }));
  app.dataset.path = path.id; // el color y la forma de cada ruta salen de este atributo (ver aprende.css)
  if (state.session === "anon") {
    // Sin sesión: directo a entrar, y de vuelta aquí (misma ruta) al terminar. La pantalla queda de respaldo por si el
    // navegador no deja redirigir.
    show(messageView({
      title: "Entra para aprender",
      text: "Las rutas son gratis con tu cuenta y tu avance queda guardado en ella (puedes eliminarla cuando quieras).",
      action: { href: LOGIN(), label: "Entrar o crear mi cuenta" },
    }));
    return location.replace(LOGIN());
  }
  if (state.session === "unavailable") {
    return show(messageView({ title: "Aprende no está disponible aquí", text: "Esta copia no tiene configurado el inicio de sesión. Entra desde la dirección oficial del sitio." }));
  }
  if (state.session === "consent") {
    return show(messageView({ title: "Un paso más antes de empezar", text: "Para guardar tu avance necesitamos que aceptes el aviso de privacidad vigente.", action: { href: LOGIN(), label: "Revisar y aceptar" } }));
  }
  if (state.session === "relogin") {
    return show(messageView({ title: "No pudimos consultar tu cuenta", text: "El sitio no reconoció tu sesión. Entra de nuevo.", action: { href: LOGIN(), label: "Entrar de nuevo" } }));
  }
  if (state.session === "error") {
    return show(messageView({ title: "No pudimos consultar tu cuenta", text: "Revisa tu conexión e inténtalo de nuevo en un minuto.", action: { label: "Reintentar", onclick: () => location.reload() } }));
  }
  // Antes de la primera ruta, el instrumento (O30); al elegirlo se sigue a donde se iba.
  if (!state.instrument) {
    return show(
      link("#/", "ap-back", "← Escuela"),
      pickerCard({ onPick: pickInstrument, title: "Antes de empezar: ¿con qué instrumento quieres aprender?" }));
  }
  const lesson = route.view === "lesson" ? lessonById(path, route.lesson) : null;
  return lesson ? lessonView(path, lesson) : pathView(path);
}

function route() {
  unmount?.();
  unmount = null;
  scrollTo(0, 0);
  delete app.dataset.path;
  const r = parseRoute(location.hash);
  header(r);
  if (needsAccount(r)) return lessonsRoute(r);
  const ctx = {
    school: state.school, logged: logged(), progress: state.progress, loginHref: LOGIN(),
    instrument: state.instrument, picking: state.picking, onPick: pickInstrument,
    onChange: () => { state.picking = true; route(); document.getElementById("h-instrumento")?.scrollIntoView({ block: "center" }); },
  };
  if (r.view === "ficha") {
    const item = state.school.ficha(r.id);
    // Una ficha sin guías publicados no existe todavía: a la portada, sin aviso.
    if (!item) {
      history.replaceState(null, "", "#/");
      return route();
    }
    return show(...fichaView(ctx, item));
  }
  if (r.view === "guides") {
    show(...guidesView(ctx));
    const card = r.id ? document.getElementById(`guia-${r.id}`) : null;
    if (card) {
      card.classList.add("is-focus");
      card.scrollIntoView({ block: "center" });
    }
    return;
  }
  show(...homeView(ctx));
}

// --- arranque: los guías publicados y, si hay una sesión, la cuenta (consentimiento y avance)
async function loadAccount() {
  try {
    state.auth = await createAuth(apiKey);
  } catch {
    state.session = "error";
    return;
  }
  // «Hay una sesión»: las páginas de tema del sitio y la escuela solo cargan Firebase si existe esta marca.
  try {
    state.auth.user ? localStorage.setItem(SESSION_HINT, "1") : localStorage.removeItem(SESSION_HINT);
  } catch { /* sin almacenamiento */ }
  if (!state.auth.user) return;
  state.api = createApi({ getToken: state.auth.getToken });
  try {
    const consent = await state.api.consent();
    if (consent.accepted !== consent.current) {
      state.session = "consent";
      return;
    }
    state.progress = await state.api.progress();
    state.session = "user";
  } catch (error) {
    state.session = error instanceof ApiError && error.status === 404 ? "relogin" : "error";
  }
}

async function boot() {
  addEventListener("hashchange", route);
  // Vista previa local (`npm run dev:preview`): sin sesión ni servidor. Solo existe si la variable se define al construir; el
  // pipeline no la define, así que en producción este bloque no queda en el paquete. `?sesion=no` la muestra sin cuenta y
  // `?guias=prueba` suma guías inventados para ver las clases de bajo y la ficha de saxo que aparecen al publicarlos.
  if (import.meta.env.VITE_LOCAL_PREVIEW) {
    const params = new URLSearchParams(location.search);
    state.session = params.get("sesion") === "no" ? "anon" : "user";
    state.api = previewApi();
    state.school = buildSchool(params.get("guias") === "prueba" ? previewGuides() : []);
    return route();
  }
  show(el("p", { class: "ap-loading" }, "Cargando…"));
  const guides = loadGuides();
  if (!apiKey) state.session = "unavailable";
  else if (hasSessionHint()) await loadAccount();
  state.school = buildSchool(await guides);
  route();
}

boot();
