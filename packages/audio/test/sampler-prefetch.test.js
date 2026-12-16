import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// O34: bajar las muestras antes de cualquier gesto, sin crear ni reanudar el contexto de audio (en iOS, reanudar fuera de
// un gesto puede hacer creer a la vigilancia de O28 que el audio se trabó).
let created = 0;
let resumed = 0;
let decoded = 0;
class FakeContext {
  state = "suspended";
  get currentTime() { return performance.now() / 1000; }
  destination = {};
  constructor() { created += 1; }
  resume() { resumed += 1; this.state = "running"; return Promise.resolve(); }
  decodeAudioData() { decoded += 1; return Promise.resolve({}); }
}
let fetched = [];

let createSampler, createInstrumentSound, currentAudioContext, resumeAudio;
beforeAll(async () => {
  globalThis.AudioContext = FakeContext;
  globalThis.fetch = (url) => {
    fetched.push(url);
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) });
  };
  ({ createSampler } = await import("../src/sampler.js"));
  ({ createInstrumentSound } = await import("../src/instrument.js"));
  ({ currentAudioContext, resumeAudio } = await import("../src/context.js"));
});
afterAll(() => {
  delete globalThis.AudioContext;
  delete globalThis.fetch;
});

describe("sampler: bajar antes de tiempo (O34)", () => {
  it("prefetch baja todo, avisa el avance y no crea ni reanuda el contexto", async () => {
    const s = createSampler({ baseUrl: "/s/g", notes: [60, 62, 64, 65, 67, 69, 71, 72] });
    const seen = [];
    s.onProgress((p) => seen.push(p.loaded));
    expect(s.progress()).toEqual({ loaded: 0, total: 8 });
    await s.prefetch();
    expect(fetched).toHaveLength(8);
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(s.progress()).toEqual({ loaded: 8, total: 8 });
    expect(s.isReady()).toBe(false); // bajadas, no decodificadas
    expect(currentAudioContext()).toBeNull();
    expect(created).toBe(0);
    expect(resumed).toBe(0);
  });

  it("preload, tras un gesto, decodifica lo bajado sin volver a bajarlo", async () => {
    const s = createSampler({ baseUrl: "/s/h", notes: [60, 64, 67] });
    await s.prefetch();
    const before = fetched.length;
    resumeAudio(); // el gesto
    await s.preload();
    expect(fetched.length).toBe(before);
    expect(decoded).toBeGreaterThanOrEqual(3);
    expect(s.isReady()).toBe(true);
  });

  it("dos prefetch seguidos bajan una sola vez", async () => {
    const s = createSampler({ baseUrl: "/s/i", notes: [60, 64] });
    const before = fetched.length;
    await Promise.all([s.prefetch(), s.prefetch()]);
    expect(fetched.length - before).toBe(2);
  });

  it("el bajo baja sus muestras y las de la guitarra, y suma el avance de las dos", async () => {
    const s = createInstrumentSound("bass", { baseUrl: "/s/j" });
    const total = s.progress().total;
    expect(total).toBeGreaterThan(80);
    const seen = vi.fn();
    s.onProgress(seen);
    await s.prefetch();
    expect(s.progress()).toEqual({ loaded: total, total });
    expect(seen).toHaveBeenLastCalledWith({ loaded: total, total });
  });
});
