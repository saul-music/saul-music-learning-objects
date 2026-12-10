import { describe, expect, it } from "vitest";
import { bassArpeggio, bassPattern, BASS_TUNING } from "../src/bass.js";
import { closeVoicing, forInstrument, gameInstrument, instrumentId } from "../src/instrument.js";

describe("instrumento (O30)", () => {
  it("lo desconocido es guitarra; acepta el nombre en español", () => {
    expect(instrumentId("keyboard")).toBe("keyboard");
    expect(instrumentId("teclado")).toBe("keyboard");
    expect(instrumentId("bajo")).toBe("bass");
    expect(instrumentId(undefined)).toBe("guitar");
    expect(instrumentId("arpa")).toBe("guitar");
  });

  it("los metadatos de una variante reemplazan solo lo que traen, y aplicarla dos veces da lo mismo", () => {
    const meta = {
      id: "x", general: { title: "Eco en el mástil", subtitle: "S" }, educational: { instrument: "guitar", difficulty: "easy" },
      pedagogy: { objective: "O", content: [{ title: "a" }] },
      variants: { keyboard: { general: { title: "Eco en el teclado" }, educational: { instrument: "keyboard" }, pedagogy: { content: [{ title: "b" }] } } },
    };
    const k = forInstrument(meta, "keyboard");
    expect(k.general).toEqual({ title: "Eco en el teclado", subtitle: "S" });
    expect(k.educational).toEqual({ instrument: "keyboard", difficulty: "easy" });
    expect(k.pedagogy).toEqual({ objective: "O", content: [{ title: "b" }] });
    expect(forInstrument(k, "keyboard")).toEqual(k);
    expect(forInstrument(meta, "bass")).toBe(meta); // sin variante: igual
    expect(forInstrument(meta, undefined)).toBe(meta);
  });

  it("un juego de un solo instrumento se monta siempre con ese; los demás, con el elegido", () => {
    expect(gameInstrument({ fixedInstrument: "guitar" }, "keyboard")).toBe("guitar");
    expect(gameInstrument({}, "bajo")).toBe("bass");
    expect(gameInstrument(undefined, undefined)).toBe("guitar");
  });

  it("una variante puede cambiar el texto de los prerrequisitos; si no lo trae, quedan los de siempre", () => {
    const relation = [{ kind: "requires", resource: { identifier: "a", description: "con cejilla" } }];
    const meta = { general: {}, educational: {}, pedagogy: {}, relation, variants: {
      keyboard: { relation: [{ kind: "requires", resource: { identifier: "a", description: "en el teclado" } }] }, bass: {} } };
    expect(forInstrument(meta, "keyboard").relation[0].resource.description).toBe("en el teclado");
    expect(forInstrument(meta, "bass").relation).toBe(relation);
  });

  it("posición cerrada: la nota más grave abajo, en la octava de C3, y el resto apilado sin repetir", () => {
    expect(closeVoicing([40, 47, 52, 56, 59, 64])).toEqual([52, 56, 59]); // E mayor de guitarra → E3 G#3 B3
    expect(closeVoicing([47, 55, 62, 67])).toEqual([59, 62, 67]); // G/B: B3 D4 G4
    expect(closeVoicing([45, 52, 55, 61, 64])).toEqual([57, 61, 64, 67]); // A7: A3 C#4 E4 G4
    expect(closeVoicing([])).toEqual([]);
  });
});

describe("el bajo (O30)", () => {
  it("los patrones suenan las notas del acorde", () => {
    const pcs = (dots) => dots.map((d) => d.midi % 12);
    expect(pcs(bassPattern(4, 3, "major"))).toEqual([7, 11, 2, 7]); // G: G B D G
    expect(pcs(bassPattern(4, 3, "minor"))).toEqual([7, 10, 2, 7]); // Gm: G Bb D G
    expect(pcs(bassPattern(3, 3, "7"))).toEqual([0, 4, 7, 10]); // C7: C E G Bb
    for (const d of bassPattern(4, 3, "minor")) expect(d.midi).toBe(BASS_TUNING[d.string] + d.fret);
  });

  it("de mayor a menor solo baja la 3ª, un traste en la misma cuerda", () => {
    const maj = bassPattern(3, 5, "major");
    const min = bassPattern(3, 5, "minor");
    expect(maj[1].string).toBe(min[1].string);
    expect(maj[1].fret - min[1].fret).toBe(1);
    expect(maj.filter((d, i) => d.fret !== min[i].fret)).toHaveLength(1);
  });

  it("un arpegio cualquiera: la nota más grave en la cuerda 4 o 3, entre los trastes 2 y 9, y todo en una caja", () => {
    for (let pc = 0; pc < 12; pc++) {
      const dots = bassArpeggio(closeVoicing([48 + pc, 52 + pc, 55 + pc, 58 + pc]));
      expect([4, 3]).toContain(dots[0].string);
      expect(dots[0].fret).toBeGreaterThanOrEqual(2);
      expect(dots[0].fret).toBeLessThanOrEqual(9);
      expect(dots.map((d) => d.midi % 12)).toEqual([0, 4, 7, 10].map((i) => (pc + i) % 12));
      for (const d of dots) expect(Math.abs(d.fret - dots[0].fret)).toBeLessThanOrEqual(3);
    }
  });
});
