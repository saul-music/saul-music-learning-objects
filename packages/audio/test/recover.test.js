import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Un contexto de iPhone «zombi»: dice running, resume() resuelve y el reloj no avanza hasta que algo lo despierta.
let t;
let alive;
let events;
let wakeOn; // qué paso despierta el reloj: "audio", "suspend" o null (nada)
let ticker;

class FakeContext {
  constructor() {
    this.state = "running";
    this.sampleRate = 48000;
  }
  get currentTime() {
    return t;
  }
  resume() {
    events.push("ctx.resume");
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    events.push("ctx.suspend");
    this.state = "suspended";
    if (wakeOn === "suspend") alive = true;
    return Promise.resolve();
  }
}

const boot = async () => {
  vi.resetModules();
  const mod = await import("../src/context.js");
  return mod;
};

const gesture = async (mod, ms = 4000) => {
  mod.resumeAudio();
  await vi.advanceTimersByTimeAsync(ms);
};

beforeEach(() => {
  vi.useFakeTimers();
  t = 0;
  alive = false;
  events = [];
  wakeOn = null;
  ticker = setInterval(() => { if (alive) t += 0.1; }, 100);
  globalThis.AudioContext = FakeContext;
  globalThis.Audio = class {
    play() {
      events.push("audio.play");
      if (wakeOn === "audio") alive = true;
      return Promise.resolve();
    }
  };
  const session = { _type: "auto", get type() { return this._type; }, set type(v) { events.push(`session=${v}`); this._type = v; } };
  Object.defineProperty(globalThis.navigator, "audioSession", { value: session, configurable: true });
});
afterEach(() => {
  clearInterval(ticker);
  vi.useRealTimers();
  delete globalThis.AudioContext;
  delete globalThis.Audio;
  delete globalThis.navigator.audioSession;
});

const fakeDoc = () => {
  const handlers = {};
  return { visibilityState: "visible", handlers, addEventListener: (type, f) => { handlers[type] = f; }, removeEventListener: () => {} };
};

describe("vigilar el reloj tras reanudar (O28)", () => {
  it("con el contexto corriendo y sin haber vuelto de otra app no vigila nada (un toque normal)", async () => {
    alive = true;
    const mod = await boot();
    mod.audioContext();
    events.length = 0;
    await gesture(mod);
    expect(events).toEqual(["session=playback", "ctx.resume"]);
  });

  it("si el reloj avanza tras reanudar, no hay recuperación", async () => {
    alive = true;
    const mod = await boot();
    const doc = fakeDoc();
    mod.installGestureUnlock(doc);
    mod.audioContext();
    doc.handlers.visibilitychange();
    events.length = 0;
    await gesture(mod);
    expect(events).toEqual(["session=playback", "ctx.resume"]);
  });

  it("reloj quieto tras volver: primer paso = sesión + <audio> silencioso + resume; si despierta, no sigue", async () => {
    wakeOn = "audio";
    const mod = await boot();
    const doc = fakeDoc();
    mod.installGestureUnlock(doc);
    mod.audioContext();
    doc.handlers.visibilitychange();
    events.length = 0;
    const stuck = vi.fn();
    mod.onAudioStuck(stuck);
    await gesture(mod);
    expect(events).toEqual(["session=playback", "ctx.resume", "session=auto", "session=playback", "audio.play", "ctx.resume"]);
    expect(stuck).not.toHaveBeenCalled();
  });

  it("si el primer paso no despierta el reloj, prueba suspend + resume", async () => {
    wakeOn = "suspend";
    const mod = await boot();
    const doc = fakeDoc();
    mod.installGestureUnlock(doc);
    mod.audioContext();
    doc.handlers.visibilitychange();
    events.length = 0;
    await gesture(mod);
    expect(events).toEqual(["session=playback", "ctx.resume", "session=auto", "session=playback", "audio.play", "ctx.resume", "ctx.suspend", "ctx.resume"]);
  });

  it("si nada despierta el reloj, avisa una vez y deja de insistir tras 3 recuperaciones", async () => {
    const mod = await boot();
    const doc = fakeDoc();
    mod.installGestureUnlock(doc);
    mod.audioContext();
    doc.handlers.visibilitychange();
    const stuck = vi.fn();
    mod.onAudioStuck(stuck);
    for (let i = 0; i < 5; i++) await gesture(mod, 5000);
    expect(stuck).toHaveBeenCalledTimes(1);
    expect(stuck).toHaveBeenCalledWith(true);
    expect(events.filter((e) => e === "audio.play")).toHaveLength(3);
  });

  it("tras un reloj quieto, los toques siguientes vuelven a verificar y, si el reloj corre, se apaga el aviso", async () => {
    const mod = await boot();
    const doc = fakeDoc();
    mod.installGestureUnlock(doc);
    mod.audioContext();
    doc.handlers.visibilitychange();
    const stuck = vi.fn();
    mod.onAudioStuck(stuck);
    await gesture(mod, 5000);
    expect(stuck).toHaveBeenLastCalledWith(true);
    alive = true; // el sistema soltó el audio
    await gesture(mod, 5000);
    expect(stuck).toHaveBeenLastCalledWith(false);
  });

  it("sin reloj medible (navegador sin currentTime numérico) no vigila", async () => {
    globalThis.AudioContext = class { constructor() { this.state = "suspended"; } resume() { events.push("ctx.resume"); return Promise.resolve(); } };
    const mod = await boot();
    mod.audioContext();
    events.length = 0;
    await gesture(mod);
    expect(events).toEqual(["session=playback", "ctx.resume"]);
  });
});
