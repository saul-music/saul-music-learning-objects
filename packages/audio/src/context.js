// Un solo contexto de audio para todo el playground (guitarra y efectos), preparado para iPhone.
//
// Por qué: en iOS, Web Audio respeta el interruptor de silencio del costado; con el teléfono en
// silencio no suena nada aunque el volumen esté alto. El reproductor de Acordia lo resuelve
// declarando la sesión de audio como reproducción («playback», Safari 16.4+); aquí se hace lo mismo
// y, en iOS más antiguo, se toca un <audio> silencioso en el primer toque, que cambia la sesión.
// Además, iOS suspende o «interrumpe» el contexto al cambiar de app: solo un gesto lo reanuda, así
// que se reanuda en cada toque.

import { addVisibleHook, audioDebugEnabled, logAudio } from "./diagnostics.js";

// 20 ms de silencio en WAV (8 bits, 8 kHz): solo sirve para cambiar la sesión de audio en iOS antiguo.
const SILENT_WAV = "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";

let ctx = null;
let htmlUnlocked = false;
const listeners = new Set();

/** Declara la sesión de audio como reproducción: así iOS no la calla con el interruptor de silencio. */
export function setPlaybackSession() {
  try {
    if (globalThis.navigator?.audioSession) globalThis.navigator.audioSession.type = "playback";
  } catch {
    /* sin soporte: se usa el <audio> silencioso */
  }
}

/** El contexto si ya existe, sin crearlo (para mirar su estado). */
export const currentAudioContext = () => ctx;

/** El contexto compartido (se crea la primera vez). Devuelve null si el navegador no tiene Web Audio. */
export function audioContext() {
  if (ctx) return ctx;
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctor) return null;
  setPlaybackSession();
  ctx = new Ctor();
  logAudio("create", { state: ctx.state, rate: ctx.sampleRate, session: globalThis.navigator?.audioSession?.type });
  ctx.onstatechange = () => {
    logAudio("statechange", { state: ctx.state });
    listeners.forEach((f) => f(ctx.state));
  };
  return ctx;
}

/** iOS antiguo (sin audioSession): un <audio> silencioso tocado en un gesto pasa la sesión a reproducción. */
function unlockHtmlAudio() {
  if (htmlUnlocked || globalThis.navigator?.audioSession || typeof Audio === "undefined") return;
  htmlUnlocked = true;
  try {
    const a = new Audio(SILENT_WAV);
    a.setAttribute("x-webkit-airplay", "deny");
    a.preload = "auto";
    const p = a.play();
    if (p?.catch) p.catch(() => { htmlUnlocked = false; });
  } catch {
    htmlUnlocked = false;
  }
}

/** Solo con el diagnóstico activo: anota cómo termina `resume()` (resuelto, rechazado o sin respuesta tras 1,5 s). */
function trackResume(c, p) {
  let settled = false;
  const timer = setTimeout(() => {
    if (!settled) logAudio("resume-pending", { state: c.state });
  }, 1500);
  const done = (event, detail) => {
    settled = true;
    clearTimeout(timer);
    logAudio(event, detail);
  };
  p?.then?.(
    () => done("resume-ok", { state: c.state }),
    (err) => done("resume-error", { state: c.state, error: err?.name ?? "error" }),
  );
}

// La pestaña volvió a verse y aún no hubo un gesto: el próximo gesto verifica que el reloj del contexto corra.
let returned = false;
// Una verificación anterior halló el reloj quieto: los gestos siguientes vuelven a verificar hasta que corra.
let suspect = false;
// Solo con el diagnóstico: al volver a la pestaña se anota si el reloj avanza.
addVisibleHook(() => checkClock("al-volver"));

/** Solo con el diagnóstico: ¿el reloj del contexto avanza? Un contexto «running» con el reloj quieto no saca sonido. */
export function checkClock(why, wait = 500) {
  const c = ctx;
  if (!c || !audioDebugEnabled()) return;
  const t0 = c.currentTime;
  setTimeout(() => logAudio("clock", { test: why, state: c.state, clock: c.currentTime > t0 ? "avanza" : "quieto" }), wait);
}

// --- O28: vigilar el reloj tras reanudar y, si no corre, intentar recuperar el audio.
// Los registros de O26/O27 (iPhone, WhatsApp y volver) muestran un contexto «running» cuyo `resume()` resuelve bien pero
// cuyo reloj no vuelve a avanzar; un contexto nuevo tampoco corre, y un <audio> sí suena. Por eso no se recrea el contexto.
const CHECK_MS = 400; // cuánto esperar para ver si el reloj avanza
const STEP_TIMEOUT_MS = 1000; // una promesa de iOS que no responde no debe colgar la recuperación
const MIN_GAP_MS = 3000; // entre dos vigilancias
const MAX_FAILURES = 3; // recuperaciones fallidas seguidas antes de rendirse
let watching = false;
let lastRunAt = -Infinity;
let failures = 0;
let stuck = false;
const stuckListeners = new Set();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const withTimeout = (p, ms = STEP_TIMEOUT_MS) => Promise.race([Promise.resolve(p), sleep(ms)]);

/** Avisa cuando el audio quedó sin recuperación (true) o volvió a andar (false). */
export function onAudioStuck(fn) {
  stuckListeners.add(fn);
  return () => stuckListeners.delete(fn);
}
function setStuck(value) {
  if (stuck === value) return;
  stuck = value;
  stuckListeners.forEach((f) => f(value));
}

async function clockRuns(c) {
  const t0 = c.currentTime;
  await sleep(CHECK_MS);
  return c.state === "running" && c.currentTime > t0;
}

/** Pasos de recuperación, en orden. Cada uno se prueba y se anota; se corta en el primero que hace correr el reloj. */
const RECOVERY_STEPS = [
  [
    "sesion-y-audio",
    async (c) => {
      const a = globalThis.navigator?.audioSession;
      if (a) {
        a.type = "auto";
        a.type = "playback";
      }
      if (typeof Audio !== "undefined") {
        const el = new Audio(SILENT_WAV);
        el.preload = "auto";
        await withTimeout(el.play());
      }
      await withTimeout(c.resume());
    },
  ],
  [
    "suspend-resume",
    async (c) => {
      await withTimeout(c.suspend());
      await withTimeout(c.resume());
    },
  ],
];

async function watchClock(c, p) {
  if (watching || Date.now() - lastRunAt < MIN_GAP_MS) return;
  watching = true;
  lastRunAt = Date.now();
  try {
    await Promise.resolve(p).catch(() => {});
    if (await clockRuns(c)) {
      suspect = false;
      failures = 0;
      setStuck(false);
      return;
    }
    suspect = true;
    logAudio("clock", { test: "tras-resume", state: c.state, clock: "quieto" });
    if (failures >= MAX_FAILURES) return;
    for (const [name, step] of RECOVERY_STEPS) {
      logAudio("recover", { test: name });
      try {
        await step(c);
      } catch (err) {
        logAudio("recover", { test: name, error: err?.name ?? "error" });
      }
      const runs = await clockRuns(c);
      logAudio("recover", { test: name, clock: runs ? "avanza" : "quieto" });
      if (runs) {
        suspect = false;
        failures = 0;
        setStuck(false);
        return;
      }
    }
    failures++;
    setStuck(true);
  } finally {
    watching = false;
  }
}

/**
 * Reanuda el audio. Llamar dentro de un gesto del usuario (toque, clic, tecla).
 * O27: se llama a `resume()` también con el contexto en «running»: tras volver de otra app, iOS puede dejarlo
 * diciendo «running»; el reproductor de render, que no falla, llama a `resume()` en cada ▶.
 * O28: cuando el contexto no corría, la pestaña acaba de volver o una verificación anterior halló el reloj quieto,
 * además se vigila que el reloj avance y, si no, se intenta recuperar.
 */
export function resumeAudio() {
  setPlaybackSession();
  unlockHtmlAudio();
  const c = audioContext();
  if (c && c.resume) {
    const debug = audioDebugEnabled();
    const needs = c.state !== "running" || returned || suspect;
    returned = false;
    // Con el diagnóstico solo se anota lo que importa (no cada toque).
    const notable = debug && needs;
    if (notable) logAudio("resume-call", { state: c.state });
    try {
      const p = c.resume();
      if (notable) trackResume(c, p);
      else if (p?.catch) p.catch(() => {});
      if (needs && typeof c.currentTime === "number") watchClock(c, p);
    } catch {
      /* se intentará en el próximo gesto */
    }
  }
  return c;
}

/** Reanuda el audio en cada toque, clic o tecla de la página (iOS lo suspende al cambiar de app). */
export function installGestureUnlock(target = globalThis.document) {
  if (!target) return () => {};
  const handler = () => resumeAudio();
  const types = ["pointerdown", "touchend", "keydown"];
  types.forEach((t) => target.addEventListener(t, handler, { capture: true, passive: true }));
  const onShow = () => {
    if (target.visibilityState === "visible") returned = true;
  };
  target.addEventListener("visibilitychange", onShow);
  return () => {
    types.forEach((t) => target.removeEventListener(t, handler, { capture: true }));
    target.removeEventListener("visibilitychange", onShow);
  };
}

/** Avisa cuando cambia el estado del contexto (para el diagnóstico). */
export function onAudioState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** decodeAudioData con promesa también en Safari antiguo (que solo acepta callbacks). */
export function decodeAudio(c, arrayBuffer) {
  return new Promise((resolve, reject) => {
    const p = c.decodeAudioData(arrayBuffer, resolve, reject);
    if (p?.then) p.then(resolve, reject);
  });
}
