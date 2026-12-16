// Registro de diagnóstico del audio (O26). Solo existe con `?debug=audio`: sin él, nada de esto se instala ni escribe,
// para no influir en un fallo que aún no entendemos (mismo criterio que RD15 del reproductor).
//
// El registro guarda solo nombres de eventos, estados del audio y tiempos: nunca cuenta, lección, avance ni rutas.
// Vive en `sessionStorage` (sobrevive a recargar la pestaña, no a cerrarla) y nada sale del navegador: lo copia la persona.

export const LOG_KEY = "acordia-audio-log";
export const FLAG_KEY = "acordia-audio-debug";
export const MAX_EVENTS = 200;

// Lo único que puede entrar a una entrada del registro. Todo lo demás se descarta.
// `loaded`, `total` y `ms`: cuántas muestras se bajaron o quedaron listas y cuánto tardó (O34).
const ALLOWED_KEYS = ["state", "visibility", "session", "sessionState", "clock", "rate", "persisted", "error", "test", "heard", "loaded", "total", "ms"];
const MAX_TEXT = 40;

/** Deja solo claves permitidas con valores simples y cortos. */
export function sanitize(detail = {}) {
  const out = {};
  for (const key of ALLOWED_KEYS) {
    const v = detail[key];
    if (typeof v === "string") out[key] = v.slice(0, MAX_TEXT);
    else if (typeof v === "number" || typeof v === "boolean") out[key] = v;
  }
  return out;
}

/** Registro circular de eventos con almacenamiento inyectable (en memoria si no hay o falla). */
export function createLog({ storage = null, max = MAX_EVENTS, now = Date.now } = {}) {
  let entries = [];
  let base = now();
  const read = () => {
    try {
      const raw = storage?.getItem(LOG_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved?.entries)) {
        entries = saved.entries.slice(-max);
        if (typeof saved.base === "number") base = saved.base;
      }
    } catch {
      /* registro ilegible: se empieza de nuevo */
    }
  };
  const write = () => {
    try {
      storage?.setItem(LOG_KEY, JSON.stringify({ base, entries }));
    } catch {
      /* sin almacenamiento: queda en memoria */
    }
  };
  read();
  return {
    add(event, detail) {
      entries.push({ t: now() - base, e: String(event).slice(0, MAX_TEXT), ...sanitize(detail) });
      if (entries.length > max) entries = entries.slice(-max);
      write();
    },
    entries: () => entries.slice(),
    clear() {
      entries = [];
      base = now();
      write();
    },
    /** Texto listo para pegar en un mensaje. */
    text(header = []) {
      const lines = entries.map(({ t, e, ...rest }) => {
        const extra = Object.entries(rest).map(([k, v]) => `${k}=${v}`).join(" ");
        return `+${(t / 1000).toFixed(1)}s ${e}${extra ? ` ${extra}` : ""}`;
      });
      return [...header, ...lines].join("\n");
    },
  };
}

let enabled = false;
let log = createLog();
const visibleHooks = [];

/** Para el contexto de audio: algo que correr cada vez que la pestaña vuelve a verse (solo con el diagnóstico). */
export function addVisibleHook(fn) {
  visibleHooks.push(fn);
}

/** Tipo y estado de la sesión de audio del navegador (Safari 16.4+): «active», «inactive» o «interrupted». */
const sessionInfo = () => {
  const a = globalThis.navigator?.audioSession;
  return a ? { session: a.type, sessionState: a.state } : {};
};

const safeStorage = () => {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
};

export const audioDebugEnabled = () => enabled;
export const audioLog = () => log;

/** Anota un evento. No hace nada si el diagnóstico está apagado. */
export function logAudio(event, detail) {
  if (enabled) log.add(event, detail);
}

/**
 * Activa el diagnóstico si la dirección trae `?debug=audio` o la pestaña ya lo tenía activo (sessionStorage).
 * `?debug=off` lo apaga. Llamar una vez, antes de crear el contexto. Devuelve si quedó activo.
 */
export function enableAudioDebug() {
  if (enabled) return true;
  const storage = safeStorage();
  const param = new URLSearchParams(globalThis.location?.search ?? "").get("debug");
  try {
    if (param === "off") storage?.removeItem(FLAG_KEY);
    else if (param === "audio") storage?.setItem(FLAG_KEY, "1");
  } catch {
    /* sin almacenamiento: vale solo para esta carga */
  }
  let on = param === "audio";
  if (!on && param !== "off") {
    try {
      on = storage?.getItem(FLAG_KEY) === "1";
    } catch {
      on = false;
    }
  }
  if (!on) return false;
  enabled = true;
  log = createLog({ storage });
  const doc = globalThis.document;
  const state = () => ({ visibility: doc?.visibilityState });
  log.add("load", { ...state(), ...sessionInfo() });
  doc?.addEventListener("visibilitychange", () => {
    log.add("visibilitychange", { ...state(), ...sessionInfo() });
    if (doc.visibilityState === "visible") visibleHooks.forEach((fn) => fn());
  });
  try {
    globalThis.navigator?.audioSession?.addEventListener?.("statechange", () => log.add("audiosession", sessionInfo()));
  } catch {
    /* sin audioSession */
  }
  doc?.addEventListener("freeze", () => log.add("freeze", state()));
  globalThis.addEventListener?.("pageshow", (ev) => log.add("pageshow", { persisted: Boolean(ev?.persisted), ...state() }));
  globalThis.addEventListener?.("pagehide", (ev) => log.add("pagehide", { persisted: Boolean(ev?.persisted), ...state() }));
  return true;
}

/** Solo para pruebas: vuelve al estado apagado. */
export function resetAudioDebugForTests() {
  enabled = false;
  log = createLog();
  visibleHooks.length = 0;
}
