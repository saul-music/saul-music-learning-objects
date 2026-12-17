// Esperar el sonido de un instrumento antes de oír una figura («Preparando sonido 40 %»).

/** «Preparando sonido 40 %», con lo bajado de cuántas muestras. */
export function preparingLabel({ loaded = 0, total = 0 } = {}) {
  const pct = total ? Math.min(100, Math.floor((loaded * 100) / total)) : 0;
  return `Preparando sonido ${pct} %`;
}

/** Cuánto se espera el sonido antes de abrir el juego igual (como «Cargando sonido» del reproductor del sitio, RD6). */
export const READY_TIMEOUT_MS = 10_000;

/** Espera `promise` hasta `ms`. Devuelve true si terminó a tiempo y false si se acabó la espera. */
export function waitReady(promise, ms = READY_TIMEOUT_MS, sleep = (t) => new Promise((r) => setTimeout(r, t))) {
  return Promise.race([Promise.resolve(promise).then(() => true, () => true), sleep(ms).then(() => false)]);
}
