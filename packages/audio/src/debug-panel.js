// Panel de diagnóstico de audio (O26): plegado por defecto para no tapar el juego en un celular.
// Tres pitidos que distinguen dónde está el fallo: el contexto de la página, un contexto nuevo y un <audio>.
// Si los dos últimos tampoco suenan, la sesión de audio del navegador está atascada y no es cosa de la página.
import { audioContext, currentAudioContext, resumeAudio } from "./context.js";
import { audioDebugEnabled, audioLog, logAudio } from "./diagnostics.js";

/** WAV de un tono de 440 Hz (8 bits, 8 kHz) como data URI, para probar un elemento <audio>. */
export function beepWavUri(ms = 300, hz = 440, rate = 8000) {
  const n = Math.round((rate * ms) / 1000);
  const bytes = new Uint8Array(44 + n);
  const dv = new DataView(bytes.buffer);
  const str = (o, t) => [...t].forEach((ch, i) => bytes.set([ch.charCodeAt(0)], o + i));
  str(0, "RIFF"); dv.setUint32(4, 36 + n, true); str(8, "WAVEfmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  str(36, "data"); dv.setUint32(40, n, true);
  for (let i = 0; i < n; i++) bytes[44 + i] = 128 + Math.round(90 * Math.sin((2 * Math.PI * hz * i) / rate));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return `data:audio/wav;base64,${btoa(bin)}`;
}

function tone(c, seconds = 0.3) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.frequency.value = 440;
  gain.gain.value = 0.2;
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + seconds);
  return osc;
}

/**
 * Monta el panel si el diagnóstico está activo. `extraTests` suma pruebas propias de la app: [{ label, run }].
 * Devuelve el elemento, o null si el diagnóstico está apagado.
 */
export function mountAudioDebugPanel({ extraTests = [], root = globalThis.document?.body } = {}) {
  if (!audioDebugEnabled() || !root) return null;
  const doc = root.ownerDocument;
  const mk = (tag, cls, text) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  let lastTest = "ninguna";
  const box = mk("aside", "ac-audiodebug");
  const toggle = mk("button", "ac-audiodebug__toggle", "Diagnóstico de audio");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  const body = mk("div", "ac-audiodebug__body");
  body.hidden = true;
  const info = mk("pre", "ac-audiodebug__info");
  const status = mk("p", "ac-audiodebug__status");
  let lastClock = null;
  let lastAt = 0;
  let clockLabel = "sin medir";
  const paint = () => {
    const c = currentAudioContext();
    const t = c ? c.currentTime : null;
    // Se compara con la lectura anterior solo si pasó casi medio segundo (dos lecturas seguidas darían «quieto» falso).
    const nowMs = performance.now();
    if (t != null && lastClock != null && nowMs - lastAt >= 400) {
      clockLabel = t > lastClock ? "avanza" : "quieto";
      lastClock = t;
      lastAt = nowMs;
    } else if (t != null && lastClock == null) {
      lastClock = t;
      lastAt = nowMs;
    }
    const clock = t == null ? "-" : `${t.toFixed(2)} s (${clockLabel})`;
    const a = globalThis.navigator?.audioSession;
    info.textContent = [
      `contexto: ${c ? c.state : "sin crear"}`,
      `reloj: ${clock}`,
      `sesión de audio: ${a ? `${a.type} / ${a.state}` : "no disponible"}`,
      `frecuencia: ${c ? c.sampleRate : "-"} Hz`,
      `pantalla: ${doc.visibilityState}`,
      `eventos en el registro: ${audioLog().entries().length}`,
    ].join("\n");
  };
  const btn = (label, fn) => {
    const b = mk("button", "ac-audiodebug__btn", label);
    b.type = "button";
    b.addEventListener("click", () => { fn(); setTimeout(paint, 300); });
    return b;
  };
  const run = (name, fn) => () => {
    lastTest = name;
    logAudio("test", { test: name });
    status.textContent = `Prueba: ${name}. ¿Se oyó?`;
    try { fn(); } catch (err) { logAudio("test-error", { test: name, error: err?.name ?? "error" }); }
  };
  const tests = [
    ["página", run("pagina", () => { const c = resumeAudio() ?? audioContext(); if (c) tone(c); })],
    ["contexto nuevo", run("contexto-nuevo", () => {
      const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
      const c = new Ctor();
      const osc = c.resume ? (c.resume(), tone(c)) : tone(c);
      osc.onended = () => { logAudio("test-end", { test: "contexto-nuevo", state: c.state }); c.close?.(); };
    })],
    ["audio HTML", run("audio-html", () => {
      const a = new Audio(beepWavUri());
      a.play().then(() => logAudio("test-end", { test: "audio-html" }), (err) => logAudio("test-error", { test: "audio-html", error: err?.name ?? "error" }));
    })],
    ...extraTests.map((t) => [t.label, run(t.label, t.run)]),
  ];
  const copy = btn("Copiar registro", async () => {
    const header = [`diagnóstico de audio (${new Date().toISOString().slice(0, 10)})`, info.textContent];
    const text = audioLog().text(header);
    try {
      await globalThis.navigator.clipboard.writeText(text);
      status.textContent = "Registro copiado.";
    } catch {
      status.textContent = "No se pudo copiar: selecciona el texto de abajo.";
      const ta = mk("textarea", "ac-audiodebug__text");
      ta.value = text;
      ta.readOnly = true;
      body.append(ta);
      ta.select();
    }
  });
  body.append(
    info,
    ...tests.map(([label, fn]) => btn(label, fn)),
    btn("Se oyó", () => { logAudio("heard", { test: lastTest, heard: true }); status.textContent = "Anotado: se oyó."; }),
    btn("No se oyó", () => { logAudio("heard", { test: lastTest, heard: false }); status.textContent = "Anotado: no se oyó."; }),
    copy,
    btn("Limpiar", () => { audioLog().clear(); status.textContent = "Registro vacío."; }),
    status,
  );
  toggle.addEventListener("click", () => {
    body.hidden = !body.hidden;
    toggle.setAttribute("aria-expanded", String(!body.hidden));
    paint();
  });
  box.append(toggle, body);
  root.append(box);
  paint();
  setInterval(() => { if (!body.hidden) paint(); }, 1000);
  return box;
}
