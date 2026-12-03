import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLog, LOG_KEY, MAX_EVENTS, sanitize } from "../src/diagnostics.js";

const fakeStorage = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};

describe("registro de diagnóstico", () => {
  it("guarda como máximo 200 eventos y descarta los más viejos", () => {
    const log = createLog();
    for (let i = 0; i < MAX_EVENTS + 25; i++) log.add("e", { rate: i });
    const all = log.entries();
    expect(all).toHaveLength(MAX_EVENTS);
    expect(all[0].rate).toBe(25);
  });

  it("sobrevive a recargar: se relee desde el almacenamiento", () => {
    const storage = fakeStorage();
    createLog({ storage }).add("statechange", { state: "interrupted" });
    const after = createLog({ storage });
    expect(after.entries().map((e) => e.e)).toEqual(["statechange"]);
    expect(after.entries()[0].state).toBe("interrupted");
  });

  it("un almacenamiento ilegible o que falla no rompe nada", () => {
    const bad = { getItem: () => "{no es json", setItem: () => { throw new Error("lleno"); } };
    const log = createLog({ storage: bad });
    expect(() => log.add("e", { state: "running" })).not.toThrow();
    expect(log.entries()).toHaveLength(1);
  });

  it("solo entran las claves permitidas, con valores simples y cortos", () => {
    const out = sanitize({ state: "running", email: "a@b.c", uid: "u1", lesson: "x", error: { name: "N" }, rate: 48000, test: "x".repeat(200) });
    expect(Object.keys(out).sort()).toEqual(["rate", "state", "test"]);
    expect(out.test).toHaveLength(40);
  });

  it("el texto copiable lleva cabecera y una línea por evento", () => {
    let t = 1000;
    const log = createLog({ now: () => t });
    t = 3500;
    log.add("resume-pending", { state: "interrupted" });
    expect(log.text(["cabecera"])).toBe("cabecera\n+2.5s resume-pending state=interrupted");
  });

  it("limpiar vacía el registro también en el almacenamiento", () => {
    const storage = fakeStorage();
    const log = createLog({ storage });
    log.add("e");
    log.clear();
    expect(JSON.parse(storage.m.get(LOG_KEY)).entries).toEqual([]);
  });
});

describe("activación con ?debug=audio", () => {
  let listeners;
  beforeEach(() => {
    vi.resetModules();
    listeners = [];
    globalThis.location = { search: "" };
    globalThis.sessionStorage = fakeStorage();
    globalThis.document = { visibilityState: "visible", addEventListener: (t) => listeners.push(`doc:${t}`) };
    globalThis.addEventListener = (t) => listeners.push(`win:${t}`);
  });
  afterEach(() => {
    delete globalThis.location;
    delete globalThis.sessionStorage;
    delete globalThis.document;
    delete globalThis.addEventListener;
  });

  it("sin el parámetro no instala oyentes ni escribe nada", async () => {
    const d = await import("../src/diagnostics.js");
    expect(d.enableAudioDebug()).toBe(false);
    d.logAudio("create", { state: "suspended" });
    expect(listeners).toEqual([]);
    expect(d.audioLog().entries()).toEqual([]);
    expect(globalThis.sessionStorage.m.size).toBe(0);
  });

  it("con el parámetro se activa, anota y deja la bandera para recargas", async () => {
    globalThis.location.search = "?debug=audio";
    const d = await import("../src/diagnostics.js");
    expect(d.enableAudioDebug()).toBe(true);
    d.logAudio("statechange", { state: "interrupted" });
    expect(d.audioLog().entries().map((e) => e.e)).toEqual(["load", "statechange"]);
    expect(listeners).toEqual(["doc:visibilitychange", "doc:freeze", "win:pageshow", "win:pagehide"]);

    vi.resetModules();
    globalThis.location.search = "";
    const again = await import("../src/diagnostics.js");
    expect(again.enableAudioDebug()).toBe(true);
    expect(again.audioLog().entries().map((e) => e.e)).toEqual(["load", "statechange", "load"]);
  });

  it("?debug=off apaga y borra la bandera", async () => {
    globalThis.sessionStorage.setItem("acordia-audio-debug", "1");
    globalThis.location.search = "?debug=off";
    const d = await import("../src/diagnostics.js");
    expect(d.enableAudioDebug()).toBe(false);
    expect(globalThis.sessionStorage.getItem("acordia-audio-debug")).toBeNull();
  });
});

describe("resume() con el diagnóstico activo", () => {
  const setup = async (resume) => {
    vi.resetModules();
    vi.useFakeTimers();
    globalThis.location = { search: "?debug=audio" };
    globalThis.sessionStorage = fakeStorage();
    globalThis.document = { visibilityState: "visible", addEventListener: () => {} };
    globalThis.addEventListener = () => {};
    globalThis.AudioContext = class { constructor() { this.state = "suspended"; this.sampleRate = 48000; } resume() { return resume(this); } };
    const d = await import("../src/diagnostics.js");
    d.enableAudioDebug();
    const c = await import("../src/context.js");
    return { d, c };
  };
  afterEach(() => {
    vi.useRealTimers();
    for (const k of ["location", "sessionStorage", "document", "addEventListener", "AudioContext"]) delete globalThis[k];
  });

  it("un resume() que nunca responde queda como resume-pending", async () => {
    const { d, c } = await setup(() => new Promise(() => {}));
    c.resumeAudio();
    vi.advanceTimersByTime(1600);
    expect(d.audioLog().entries().map((e) => e.e)).toEqual(["load", "create", "resume-call", "resume-pending"]);
  });

  it("un resume() rechazado se registra y el contexto sigue usable", async () => {
    const { d, c } = await setup(() => Promise.reject(Object.assign(new Error("x"), { name: "InvalidStateError" })));
    const ctx = c.resumeAudio();
    await vi.advanceTimersByTimeAsync(10);
    const err = d.audioLog().entries().find((e) => e.e === "resume-error");
    expect(err.error).toBe("InvalidStateError");
    expect(c.audioContext()).toBe(ctx);
    vi.advanceTimersByTime(2000);
    expect(d.audioLog().entries().some((e) => e.e === "resume-pending")).toBe(false);
  });
});

describe("tras volver a la pestaña (O27)", () => {
  let handlers;
  let clockNow;
  const fire = (t) => (handlers[t] ?? []).forEach((f) => f());
  const boot = async (state = "running") => {
    vi.resetModules();
    vi.useFakeTimers();
    handlers = {};
    clockNow = 0;
    globalThis.location = { search: "?debug=audio" };
    globalThis.sessionStorage = fakeStorage();
    globalThis.document = { visibilityState: "visible", addEventListener: (t, f) => { (handlers[t] ??= []).push(f); } };
    globalThis.addEventListener = () => {};
    const audioSession = { type: "playback", state: "active", addEventListener: (t, f) => { handlers[`as:${t}`] = f; } };
    Object.defineProperty(globalThis.navigator, "audioSession", { value: audioSession, configurable: true });
    globalThis.AudioContext = class {
      constructor() { this.state = state; this.sampleRate = 48000; }
      get currentTime() { return clockNow; }
      resume() { return Promise.resolve(); }
    };
    const d = await import("../src/diagnostics.js");
    d.enableAudioDebug();
    const c = await import("../src/context.js");
    c.audioContext();
    c.installGestureUnlock(globalThis.document);
    return { d, c, audioSession };
  };
  afterEach(() => {
    vi.useRealTimers();
    for (const k of ["location", "sessionStorage", "document", "addEventListener", "AudioContext"]) delete globalThis[k];
    delete globalThis.navigator.audioSession;
  });

  it("al volver mide el reloj: «quieto» si el contexto dice running pero no avanza", async () => {
    const { d } = await boot();
    globalThis.document.visibilityState = "visible";
    fire("visibilitychange");
    vi.advanceTimersByTime(600);
    const clock = d.audioLog().entries().find((e) => e.e === "clock");
    expect(clock).toMatchObject({ test: "al-volver", state: "running", clock: "quieto" });
  });

  it("si el reloj avanza lo anota como «avanza»", async () => {
    const { d } = await boot();
    fire("visibilitychange");
    clockNow = 0.7;
    vi.advanceTimersByTime(600);
    expect(d.audioLog().entries().find((e) => e.e === "clock").clock).toBe("avanza");
  });

  it("el primer gesto tras volver se anota aunque el contexto diga running, y los siguientes no", async () => {
    const { d, c } = await boot();
    c.resumeAudio();
    expect(d.audioLog().entries().filter((e) => e.e === "resume-call")).toHaveLength(0);
    fire("visibilitychange");
    c.resumeAudio();
    c.resumeAudio();
    expect(d.audioLog().entries().filter((e) => e.e === "resume-call")).toHaveLength(1);
  });

  it("anota el estado de la sesión de audio y sus cambios", async () => {
    const { d, audioSession } = await boot();
    audioSession.state = "interrupted";
    handlers["as:statechange"]();
    const ev = d.audioLog().entries().find((e) => e.e === "audiosession");
    expect(ev).toMatchObject({ session: "playback", sessionState: "interrupted" });
  });
});
