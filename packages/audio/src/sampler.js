// Sampler mínimo sobre Web Audio: carga muestras por nota y toca cualquier MIDI
// con la muestra más cercana, ajustando la velocidad de reproducción.
// No es un OA: es infraestructura compartida por los OA que suenan. Usa el contexto de audio único
// del playground (context.js), preparado para iPhone.
//
// O34: lo que se pide en el mismo instante (un acorde, un arpegio, la guitarra y el bajo de un acorde en el bajo, el clic y
// el acorde de un compás) es un grupo: espera todas sus muestras y parte desde una sola hora de inicio. Antes cada nota
// esperaba su muestra y sonaba al llegar, así que con las muestras sin bajar el acorde se desarmaba. Además, las muestras
// se pueden bajar antes (`prefetch`) sin tocar el contexto de audio, que solo se crea y se reanuda con un gesto.
import { audioContext, decodeAudio, resumeAudio } from "./context.js";
import { logAudio } from "./diagnostics.js";

const NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

/** Margen (s) entre programar un grupo y su hora de inicio: así todas sus notas caen en la hora pedida. */
export const LEAD = 0.02;
/** Descargas simultáneas al bajar las muestras antes de tiempo. */
const PREFETCH_POOL = 6;

/** Nombre de archivo de una muestra para un número MIDI (60 = C4), con bemoles. */
export function sampleName(midi) {
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Muestra disponible más cercana a `midi` y los semitonos que hay que desplazarla. */
export function nearestSample(midi, available) {
  let best = available[0];
  for (const m of available) {
    if (Math.abs(m - midi) < Math.abs(best - midi)) best = m;
  }
  return { sample: best, shift: midi - best };
}

// --- El grupo del instante: compartido por todos los samplers (todos usan el mismo contexto, así que la hora es común).
let group = null;

/**
 * Suma un trabajo al grupo de este instante (el turno actual de JavaScript) y devuelve la promesa de su hora de inicio.
 * @param {{ needs: Promise<unknown>[], run: (base: number) => void, fail: () => void }} job
 */
function enqueue(job) {
  if (!group) {
    const g = { jobs: [] };
    group = g;
    queueMicrotask(() => {
      if (group === g) group = null;
      flush(g);
    });
  }
  return new Promise((resolve) => group.jobs.push({ ...job, resolve }));
}

async function flush(g) {
  await Promise.allSettled(g.jobs.flatMap((j) => j.needs));
  const c = audioContext();
  if (!c) {
    g.jobs.forEach((j) => { j.fail(); j.resolve(null); });
    return;
  }
  const base = c.currentTime + LEAD;
  for (const j of g.jobs) {
    try {
      j.run(base);
    } catch {
      j.fail();
    }
    j.resolve(base);
  }
}

/**
 * @param {object} opts
 * @param {string} opts.baseUrl  carpeta con los mp3 (`A2.mp3`, `Bb3.mp3`, ...)
 * @param {number[]} opts.notes  números MIDI de las muestras que existen
 */
export function createSampler({ baseUrl, notes }) {
  const bytes = new Map(); // MIDI → promesa del archivo (bajado, sin decodificar)
  const buffers = new Map(); // MIDI → promesa del buffer decodificado (una sola por muestra)
  const ready = new Map(); // MIDI → buffer decodificado, para programar sin esperar
  const fetched = new Set(); // muestras ya bajadas (o decodificadas): el avance de la descarga
  const progressWatchers = new Set();
  let loading = null;
  let prefetching = null;
  // «Sonando»: hasta cuándo (reloj de audio) hay algo agendado, cuántos grupos esperan sus muestras y quién escucha.
  let busyUntil = 0;
  let busyTimer = null;
  let pending = 0;
  let sounding = false;
  const watchers = new Set();
  const folder = baseUrl.split("/").pop();

  function setSounding(on) {
    if (on === sounding) return;
    sounding = on;
    watchers.forEach((f) => f(on));
  }

  /** Marca que algo suena hasta `end` (segundos del reloj de audio) y avisa cuando termine todo, también lo que espera. */
  function holdUntil(c, end) {
    busyUntil = Math.max(busyUntil, end);
    clearTimeout(busyTimer);
    const check = () => {
      const left = busyUntil - c.currentTime;
      if (left > 0.02) busyTimer = setTimeout(check, left * 1000 + 30);
      else if (pending === 0) setSounding(false);
    };
    busyTimer = setTimeout(check, Math.max(0, busyUntil - c.currentTime) * 1000 + 30);
  }

  /** El contexto, reanudándolo si hace falta (solo desde un gesto o tras uno). */
  function context() {
    const c = audioContext();
    if (c && c.state !== "running") resumeAudio();
    return c;
  }

  function markFetched(midi) {
    if (fetched.has(midi)) return;
    fetched.add(midi);
    const p = { loaded: fetched.size, total: notes.length };
    progressWatchers.forEach((f) => f(p));
  }

  /** Baja el archivo de una muestra, sin tocar el contexto de audio. */
  function fetchBytes(midi) {
    if (!bytes.has(midi)) {
      const p = fetch(`${baseUrl}/${sampleName(midi)}.mp3`).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      });
      p.then(() => markFetched(midi), () => bytes.delete(midi)); // si falla, se reintenta la próxima vez
      bytes.set(midi, p);
    }
    return bytes.get(midi);
  }

  /** La muestra lista para sonar: bajada (o tomada de lo bajado antes) y decodificada. */
  function load(midi) {
    if (!buffers.has(midi)) {
      const p = fetchBytes(midi).then((ab) => decodeAudio(context(), ab));
      // decodeAudioData consume el archivo: después de intentarlo no sirve guardarlo.
      p.then((buf) => {
        ready.set(midi, buf);
        markFetched(midi);
      }, () => buffers.delete(midi)).finally(() => bytes.delete(midi));
      buffers.set(midi, p);
    }
    return buffers.get(midi);
  }

  /**
   * Programa notas como un trabajo del grupo de este instante. Cada nota: `{ midi, delay, duration, gain }`, con `delay`
   * contado desde la hora de inicio del grupo. Devuelve la promesa de esa hora (null sin Web Audio).
   */
  function schedule(list) {
    const c = context();
    if (!c) return Promise.resolve(null);
    const parts = list.map((n) => ({ ...n, ...nearestSample(n.midi, notes) }));
    pending += 1;
    setSounding(true);
    let end = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      pending -= 1;
      holdUntil(c, end);
    };
    return enqueue({
      needs: parts.map((p) => load(p.sample)),
      run(base) {
        for (const p of parts) {
          const buf = ready.get(p.sample);
          if (!buf) continue; // su muestra no llegó: el resto del grupo suena igual
          const src = c.createBufferSource();
          src.buffer = buf;
          src.playbackRate.value = 2 ** (p.shift / 12);
          const g = c.createGain();
          const t = base + p.delay;
          g.gain.setValueAtTime(p.gain, t);
          // `sustain`: la nota se sostiene y se corta al final de su duración (un acorde que dura 2 tiempos y después silencio).
          if (p.sustain && p.duration > 0.2) g.gain.exponentialRampToValueAtTime(p.gain * 0.55, t + p.duration - 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, t + p.duration);
          src.connect(g).connect(c.destination);
          src.start(t);
          src.stop(t + p.duration);
          end = Math.max(end, t + p.duration);
        }
        finish();
      },
      fail: finish,
    });
  }

  const api = {
    /** Baja todas las muestras sin crear ni reanudar el contexto de audio (se puede llamar antes de cualquier gesto). */
    prefetch() {
      if (prefetching) return prefetching;
      const t0 = Date.now();
      logAudio("samples", { test: `bajar ${folder}`, loaded: fetched.size, total: notes.length });
      const queue = notes.filter((m) => !fetched.has(m));
      const worker = async () => {
        while (queue.length) {
          const midi = queue.shift();
          // Si ya se está decodificando (un sonido la pidió antes), no se vuelve a bajar.
          if (!buffers.has(midi)) await fetchBytes(midi).catch(() => {});
        }
      };
      prefetching = Promise.all(Array.from({ length: PREFETCH_POOL }, worker)).then(() => {
        logAudio("samples", { test: `bajadas ${folder}`, loaded: fetched.size, total: notes.length, ms: Date.now() - t0 });
        if (fetched.size < notes.length) prefetching = null; // faltó alguna: otro intento puede completarla
      });
      return prefetching;
    },
    /** Deja todas las muestras listas para sonar (llamar tras un gesto del usuario). Usa lo ya bajado con `prefetch`. */
    preload() {
      if (!context()) return Promise.resolve();
      if (!loading) {
        const t0 = Date.now();
        loading = Promise.allSettled(notes.map(load)).then((results) => {
          const failed = results.filter((r) => r.status === "rejected").length;
          logAudio("samples", { test: `listas ${folder}`, loaded: ready.size, total: notes.length, ms: Date.now() - t0 });
          if (failed) loading = null; // se reintenta en la próxima llamada
        });
      }
      return loading;
    },
    /** Cuántas muestras ya se bajaron de cuántas. */
    progress() {
      return { loaded: fetched.size, total: notes.length };
    },
    /** Avisa `{ loaded, total }` cada vez que llega una muestra. Devuelve cómo dejar de escuchar. */
    onProgress(fn) {
      progressWatchers.add(fn);
      return () => progressWatchers.delete(fn);
    },
    /** ¿Están todas las muestras decodificadas, listas para sonar sin esperar? */
    isReady() {
      return ready.size === notes.length;
    },
    /** Toca una nota MIDI ahora (o dentro de `delay` segundos). Devuelve la promesa de la hora de inicio. */
    play(midi, { delay = 0, duration = 1.6, gain = 0.9, sustain = false } = {}) {
      return schedule([{ midi, delay, duration, gain, sustain }]);
    },
    /** Acorde: las notas entran con `strum` segundos de diferencia, de grave a agudo, todas desde la misma hora. */
    chord(midis, { delay = 0, strum = 0.035, duration = 2.4, gain = 0.7, sustain = false } = {}) {
      return schedule([...midis].sort((a, b) => a - b).map((midi, i) => ({ midi, delay: delay + i * strum, duration, gain, sustain })));
    },
    /** Notas una tras otra (un arpegio), separadas por `gap` segundos. */
    sequence(midis, { delay = 0, gap = 0.45, duration = 1.4, gain = 0.9 } = {}) {
      return schedule(midis.map((midi, i) => ({ midi, delay: delay + i * gap, duration, gain })));
    },
    /** Clic de metrónomo sintetizado (sin muestras); `accent` marca el tiempo 1. Parte con el grupo de su instante. */
    click({ delay = 0, accent = false, gain = 0.35 } = {}) {
      const c = context();
      if (!c) return Promise.resolve(null);
      pending += 1;
      setSounding(true);
      let end = 0;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        pending -= 1;
        holdUntil(c, end);
      };
      return enqueue({
        needs: [],
        run(base) {
          const t = base + delay;
          end = t + 0.07;
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.frequency.value = accent ? 1760 : 1175;
          g.gain.setValueAtTime(gain, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
          osc.connect(g).connect(c.destination);
          osc.start(t);
          osc.stop(t + 0.07);
          finish();
        },
        fail: finish,
      });
    },
    /** ¿Hay algo sonando, agendado o esperando sus muestras? */
    isSounding() {
      return sounding;
    },
    /** Avisa (true/false) cuando empieza o termina todo lo que suena. Devuelve cómo dejar de escuchar. */
    onSounding(fn) {
      watchers.add(fn);
      return () => watchers.delete(fn);
    },
    /** Segundos del reloj de audio (para sincronizar la vista con lo que suena). */
    now() {
      return context()?.currentTime ?? 0;
    },
  };
  return api;
}

/** Muestras de guitarra de nailon de Acordia (FluidR3_GM, CC BY 3.0): E2 a E6. */
export const GUITAR_NYLON_NOTES = (() => {
  const out = [];
  // Mismo inventario de archivos que acordia_render/web.
  const have = "A2 A3 A4 A5 Ab2 Ab3 Ab4 Ab5 B2 B3 B4 B5 Bb2 Bb3 Bb4 Bb5 C3 C4 C5 C6 D3 D4 D5 D6 Db3 Db4 Db5 Db6 E2 E3 E4 E5 E6 Eb3 Eb4 Eb5 Eb6 F2 F3 F4 F5 G2 G3 G4 G5 Gb2 Gb3 Gb4 Gb5";
  for (const n of have.split(" ")) {
    const pc = NAMES.indexOf(n.slice(0, -1));
    out.push((Number(n.at(-1)) + 1) * 12 + pc);
  }
  return out.sort((a, b) => a - b);
})();
