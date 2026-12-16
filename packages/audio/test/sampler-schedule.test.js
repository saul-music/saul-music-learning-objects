import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// O34: lo pedido en el mismo instante parte desde una sola hora, aunque sus muestras lleguen en otro orden.
// Contexto falso con reloj controlado; cada fuente anota cuándo se programó. Las descargas quedan en espera hasta que la
// prueba las suelta, en el orden que quiera.
let now = 0;
let starts = [];
class FakeContext {
  state = "running";
  get currentTime() { return now; }
  get destination() { return {}; }
  createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n) => n }; }
  createOscillator() {
    return { frequency: {}, connect: (n) => n, start: (t) => starts.push({ kind: "click", t }), stop() {} };
  }
  createBufferSource() {
    const src = { playbackRate: {}, connect: (n) => n, stop() {} };
    src.start = (t) => starts.push({ kind: "note", sample: src.buffer.sample, t });
    return src;
  }
  decodeAudioData(ab) { return Promise.resolve({ sample: ab.sample }); }
}

let requests = [];
function fakeFetch(url) {
  return new Promise((resolve, reject) => {
    const sample = url.split("/").slice(-2).join("/").replace(".mp3", "");
    requests.push({
      url, sample,
      ok: () => resolve({ ok: true, arrayBuffer: () => Promise.resolve(Object.assign(new ArrayBuffer(1), { sample })) }),
      fail: () => resolve({ ok: false, status: 404 }),
      reject,
    });
  });
}
/** Deja correr las promesas encadenadas (descarga, decodificación y el grupo). */
const settle = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};
/** Suelta las descargas pendientes de estas muestras (`carpeta/C4`), en ese orden, dando tiempo entre una y otra. */
async function arrive(...names) {
  for (const n of names) {
    now += 0.3;
    requests.find((r) => r.sample === n).ok();
    await settle();
  }
}

let createSampler, createInstrumentSound, LEAD;
beforeAll(async () => {
  globalThis.AudioContext = FakeContext;
  globalThis.fetch = fakeFetch;
  ({ createSampler, LEAD } = await import("../src/sampler.js"));
  ({ createInstrumentSound } = await import("../src/instrument.js"));
});
afterAll(() => {
  delete globalThis.AudioContext;
  delete globalThis.fetch;
});
beforeEach(() => {
  vi.useFakeTimers();
  now = 0;
  starts = [];
  requests = [];
  return () => vi.useRealTimers();
});

// C4 = 60, E4 = 64, G4 = 67, C3 = 48
const NOTES = [48, 60, 64, 67];

describe("sampler: lo pedido junto parte junto (O34)", () => {
  it("un acorde parte desde una sola hora aunque sus muestras lleguen desordenadas", async () => {
    const s = createSampler({ baseUrl: "/s/a", notes: NOTES });
    const when = s.chord([60, 64, 67], { strum: 0.01 });
    await arrive("a/G4", "a/C4", "a/E4"); // la última llega en t = 0,9
    const base = await when;
    expect(base).toBeCloseTo(0.9 + LEAD);
    const t = Object.fromEntries(starts.map((x) => [x.sample, x.t]));
    expect(t["a/C4"]).toBeCloseTo(base);
    expect(t["a/E4"]).toBeCloseTo(base + 0.01);
    expect(t["a/G4"]).toBeCloseTo(base + 0.02);
  });

  it("los espacios de un arpegio quedan exactos", async () => {
    const s = createSampler({ baseUrl: "/s/b", notes: NOTES });
    s.sequence([67, 64, 60], { gap: 0.5 });
    await arrive("b/C4", "b/G4", "b/E4");
    const ts = starts.map((x) => x.t);
    expect(ts[1] - ts[0]).toBeCloseTo(0.5);
    expect(ts[2] - ts[1]).toBeCloseTo(0.5);
    expect(starts.map((x) => x.sample)).toEqual(["b/G4", "b/E4", "b/C4"]);
  });

  it("el clic y el acorde pedidos en el mismo instante quedan alineados", async () => {
    const s = createSampler({ baseUrl: "/s/c", notes: NOTES });
    s.click({ delay: 0 });
    s.click({ delay: 0.5 });
    s.chord([60], { delay: 0 });
    await arrive("c/C4");
    const clicks = starts.filter((x) => x.kind === "click").map((x) => x.t);
    const note = starts.find((x) => x.kind === "note").t;
    expect(clicks[0]).toBeCloseTo(note);
    expect(clicks[1]).toBeCloseTo(note + 0.5);
  });

  it("con las muestras listas, suena sin esperar descargas", async () => {
    const s = createSampler({ baseUrl: "/s/d", notes: NOTES });
    s.play(60);
    await arrive("d/C4");
    starts = [];
    now = 5;
    const base = await s.play(60);
    expect(base).toBeCloseTo(5 + LEAD);
    expect(starts).toHaveLength(1);
  });

  it("una muestra que falla no calla a las demás y se vuelve a pedir la próxima vez", async () => {
    const s = createSampler({ baseUrl: "/s/e", notes: NOTES });
    s.chord([60, 64]);
    requests.find((r) => r.sample === "e/E4").fail();
    await arrive("e/C4");
    expect(starts.map((x) => x.sample)).toEqual(["e/C4"]);
    s.play(64);
    await settle();
    expect(requests.filter((r) => r.sample === "e/E4")).toHaveLength(2);
  });
});

describe("sampler: «sonando» hasta que termina de verdad (O34)", () => {
  it("sigue sonando mientras espera sus muestras y hasta el final real", async () => {
    const s = createSampler({ baseUrl: "/s/f", notes: NOTES });
    const seen = [];
    s.onSounding((on) => seen.push(on));
    s.play(60, { duration: 1 });
    expect(s.isSounding()).toBe(true);
    await vi.advanceTimersByTimeAsync(1500); // la muestra aún no llega: antes se apagaba aquí
    expect(s.isSounding()).toBe(true);
    now = 2;
    await arrive("f/C4"); // llega en t = 2,3: suena hasta 2,3 + LEAD + 1
    now = 3;
    await vi.advanceTimersByTimeAsync(1100);
    expect(s.isSounding()).toBe(true);
    now = 3.4;
    await vi.advanceTimersByTimeAsync(1100);
    expect(s.isSounding()).toBe(false);
    expect(seen).toEqual([true, false]);
  });
});

describe("bajo: la guitarra y la raíz parten juntas (O34)", () => {
  it("un acorde en el bajo programa guitarra y bajo a la misma hora", async () => {
    const s = createInstrumentSound("bass", { baseUrl: "/s" });
    s.chord([48, 52, 55], { strum: 0 });
    // El bajo llega primero y la guitarra después: antes el bajo sonaba solo y la guitarra se atrasaba.
    const order = [...requests].sort((a, b) => (a.sample.startsWith("bass") ? -1 : 1) - (b.sample.startsWith("bass") ? -1 : 1));
    for (const r of order) {
      now += 0.2;
      r.ok();
      await settle();
    }
    const ts = starts.map((x) => x.t);
    expect(starts.some((x) => x.sample.startsWith("bass-electric/"))).toBe(true);
    expect(starts.some((x) => x.sample.startsWith("guitar-nylon/"))).toBe(true);
    expect(Math.max(...ts) - Math.min(...ts)).toBeCloseTo(0);
  });
});
