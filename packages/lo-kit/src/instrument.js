// El instrumento con el que se aprende (O30): guitarra, teclado o bajo. Los juegos lo reciben en `mount` y, si no les
// llega, usan guitarra; los que no dependen del instrumento lo ignoran. Lógica pura, sin DOM.

export const INSTRUMENT_IDS = ["guitar", "keyboard", "bass"];
export const INSTRUMENT_LABEL = { guitar: "Guitarra", keyboard: "Teclado", bass: "Bajo" };
/** Cómo se nombra en una frase: «la guitarra», «el teclado», «el bajo». */
export const INSTRUMENT_THE = { guitar: "la guitarra", keyboard: "el teclado", bass: "el bajo" };
/** En las direcciones y en lo que ve la persona (`?instrumento=teclado`). */
export const INSTRUMENT_SLUG = { guitar: "guitarra", keyboard: "teclado", bass: "bajo" };

/** El instrumento válido más cercano: lo desconocido es guitarra. Acepta también el nombre en español. */
export function instrumentId(value) {
  if (INSTRUMENT_IDS.includes(value)) return value;
  const bySlug = INSTRUMENT_IDS.find((id) => INSTRUMENT_SLUG[id] === value);
  return bySlug ?? "guitar";
}

/**
 * El instrumento con que se monta un juego: el elegido, salvo que el juego enseñe lo de uno solo (`fixedInstrument` en sus
 * metadatos; p. ej. «Pulso», que enseña los golpes de la guitarra del reproductor de Acordia).
 */
export const gameInstrument = (metadata, instrument) => instrumentId(metadata?.fixedInstrument ?? instrument);

/**
 * Los metadatos de un OA para un instrumento: su variante (`variants.keyboard`, `variants.bass`), si la tiene, sobre la
 * base. Se reemplazan los campos de `general`, `educational` y `pedagogy` que la variante trae, y `relation` si la trae;
 * lo demás queda igual.
 * Aplicarla dos veces da lo mismo.
 */
export function forInstrument(metadata, instrument) {
  const v = metadata?.variants?.[instrumentId(instrument)];
  if (!v) return metadata;
  return {
    ...metadata,
    general: { ...metadata.general, ...v.general },
    educational: { ...metadata.educational, ...v.educational },
    pedagogy: { ...metadata.pedagogy, ...v.pedagogy },
    relation: v.relation ?? metadata.relation,
  };
}

/**
 * Un acorde «en posición cerrada» a partir de lo que suena (por ejemplo, una forma de guitarra): la nota más grave queda
 * abajo, en la octava de C3, y las demás notas distintas se apilan hacia arriba dentro de una octava. Es como se dibuja en
 * el teclado y como suena en el piano.
 * @param {number[]} midis
 * @returns {number[]}
 */
export function closeVoicing(midis) {
  if (!midis.length) return [];
  const sorted = [...midis].sort((a, b) => a - b);
  const bassPc = ((sorted[0] % 12) + 12) % 12;
  const bass = 48 + bassPc;
  const seen = new Set([bassPc]);
  const out = [bass];
  for (const m of sorted.slice(1)) {
    const pc = ((m % 12) + 12) % 12;
    if (seen.has(pc)) continue;
    seen.add(pc);
    out.push(bass + ((pc - bassPc + 12) % 12));
  }
  return out.sort((a, b) => a - b);
}
