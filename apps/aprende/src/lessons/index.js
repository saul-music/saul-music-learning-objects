import { BASICO } from "./basico.js";
import { INTERMEDIO } from "./intermedio.js";

/** Las rutas con lecciones, en orden. */
export const PATHS = [BASICO, INTERMEDIO];

/**
 * Rutas anunciadas que aún no existen: se muestran como «Pronto». Por ahora no se anuncia ninguna (solo existe
 * «Básico», decisión del usuario, 2026-11-24); para anunciar una, se agrega aquí con `{ id, title, blurb }`.
 */
export const COMING = [];

export const pathById = (id) => PATHS.find((p) => p.id === id) ?? null;
export const lessonById = (path, id) => path?.lessons.find((l) => l.id === id) ?? null;

/**
 * Una ruta o una lección para un instrumento (O30): lo que traiga `variants.keyboard` o `variants.bass` reemplaza a lo de
 * la guitarra. En una lección, `slides` es la lista entera o un objeto `{ índice: cambios }` que se mezcla con esa diapositiva.
 */
export function forInstrumentOf(item, instrument = "guitar") {
  const v = item?.variants?.[instrument];
  if (!v) return item;
  const { slides, ...rest } = v;
  const out = { ...item, ...rest };
  if (slides) out.slides = Array.isArray(slides) ? slides : item.slides.map((s, i) => (slides[i] ? { ...s, ...slides[i] } : s));
  return out;
}

export { forInstrumentOf as lessonFor, forInstrumentOf as pathFor };
