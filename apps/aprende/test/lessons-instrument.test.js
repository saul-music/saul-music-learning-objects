// Las lecciones en cada instrumento (O30): misma estructura, títulos iguales a los del juego y texto que vale para ese instrumento.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { forInstrument } from "@saul-music/lo-kit";
import { lessonFor, PATHS, pathFor } from "../src/lessons/index.js";
import { convertChord } from "../src/views.js";

const root = new URL("../../../", import.meta.url);
const INSTRUMENTS = ["guitar", "keyboard", "bass"];
const resolved = (inst) => PATHS.flatMap((p) => p.lessons.map((l) => lessonFor(l, inst)));

/** Todo el texto que ve la persona en una lección, con las notas de los diagramas ya pasadas al instrumento. */
function textOf(lesson, inst) {
  const out = [lesson.title, lesson.summary];
  for (const s of lesson.slides) {
    out.push(s.title, ...s.text, ...(s.listen ?? []).map((l) => l.label));
    const f = s.figure;
    if (f?.type === "table") out.push(...f.head, ...f.rows.flat());
    if (f?.type === "chords") out.push(...f.items.map((it) => (inst === "guitar" ? it.note : convertChord(it, inst).note) ?? ""));
    if (f?.type === "keychords" || f?.type === "basschords") out.push(...f.items.map((it) => it.note ?? ""));
  }
  return out.join("\n");
}

describe("lecciones por instrumento", () => {
  it.each(INSTRUMENTS)("%s: diez lecciones por ruta, cada una con 6 diapositivas con título y texto", (inst) => {
    for (const p of PATHS) {
      const path = pathFor(p, inst);
      expect(path.blurb.length).toBeGreaterThan(20);
      expect(path.lessons).toHaveLength(10);
    }
    for (const l of resolved(inst)) {
      expect(l.slides, l.id).toHaveLength(6);
      for (const s of l.slides) {
        expect(s.title?.length, l.id).toBeGreaterThan(0);
        expect(s.text.length, `${l.id}/${s.title}`).toBeGreaterThan(0);
      }
      expect(l.summary.length).toBeGreaterThan(10);
    }
  });

  it.each(INSTRUMENTS)("%s: el título de cada lección es el del juego en ese instrumento", (inst) => {
    for (const l of resolved(inst).filter((x) => x.oa)) {
      const file = new URL(`packages/${l.oa}/metadata.json`, root);
      expect(existsSync(file), l.oa).toBe(true);
      expect(forInstrument(JSON.parse(readFileSync(file, "utf8")), inst).general.title, `${inst}/${l.id}`).toBe(l.title);
    }
  });

  it.each(INSTRUMENTS)("%s: las figuras y los botones de oír tienen la forma que la app sabe dibujar y tocar", (inst) => {
    for (const l of resolved(inst)) {
      for (const s of l.slides) {
        const f = s.figure;
        if (f) expect(["keyboard", "notes", "table", "chords", "keychords", "basschords"], `${l.id}/${s.title}`).toContain(f.type);
        if (f?.type === "keychords") for (const it of f.items) expect(it.midis.length, it.name).toBeGreaterThanOrEqual(3);
        if (f?.type === "basschords") {
          for (const it of f.items) {
            expect(it.dots.length, it.name).toBeGreaterThanOrEqual(3);
            for (const d of it.dots) expect(d.fret >= 0 && d.fret <= 12 && [1, 2, 3, 4].includes(d.string)).toBe(true);
          }
        }
        if (f?.type === "chords" && inst !== "guitar") {
          for (const it of f.items) {
            const c = convertChord(it, inst);
            if (inst === "keyboard") expect(c.midis.length, it.name).toBeGreaterThanOrEqual(3);
            else expect(c.dots.length, it.name).toBeGreaterThanOrEqual(3);
          }
        }
        for (const x of s.listen ?? []) {
          const midis = x.notes ?? x.chords?.flat() ?? [];
          if (!x.shapes) expect(midis.length, `${l.id}: ${x.label}`).toBeGreaterThan(0);
          for (const m of midis) expect(Number.isInteger(m) && m >= 28 && m <= 96, `${l.id}: ${m}`).toBe(true);
        }
      }
    }
  });

  it("teclado: ninguna lección habla de cuerdas, trastes, cejilla, mástil ni guitarra", () => {
    for (const l of resolved("keyboard")) expect(textOf(l, "keyboard"), l.id).not.toMatch(/cuerda|traste|cejilla|mástil|guitarra|rasgue/i);
  });

  it("bajo: ninguna lección habla de seis cuerdas, de la 5ª o la 6ª cuerda ni de cejilla", () => {
    for (const l of resolved("bass")) expect(textOf(l, "bass"), l.id).not.toMatch(/seis cuerdas|cuerdas? [56]\b|[56]ª cuerda|cejilla|rasgue/i);
  });

  it.each([
    ["keyboard", /cuerda|traste|cejilla|mástil|guitarra|rasgue/i],
    ["bass", /seis cuerdas|cuerdas? [56]\b|[56]ª cuerda|cejilla|rasgue/i],
  ])("%s: la portada del juego de cada lección no habla de lo de la guitarra (salvo para comparar con el teclado)", (inst, guitarWords) => {
    for (const l of resolved(inst).filter((x) => x.oa)) {
      const raw = JSON.parse(readFileSync(new URL(`packages/${l.oa}/metadata.json`, root), "utf8"));
      const m = forInstrument(raw, inst);
      const p = m.pedagogy ?? {};
      const lines = [m.general.title, m.general.subtitle, m.general.description, p.objective, p.activity, p.evaluation,
        ...(p.content ?? []).flatMap((c) => [c.title, c.text]), ...(m.relation ?? []).map((r) => r.resource.description)].filter(Boolean);
      for (const line of lines) if (guitarWords.test(line)) expect(line, `${inst}/${l.oa}`).toMatch(/piano|tecla/);
    }
  });

  it("sin instrumento, cada lección es la de guitarra de siempre", () => {
    for (const p of PATHS) for (const l of p.lessons) expect(lessonFor(l, "guitar")).toBe(l);
    for (const p of PATHS) for (const l of p.lessons) expect(lessonFor(l)).toBe(l);
  });

  it("clave americana también en las variantes", () => {
    const text = INSTRUMENTS.flatMap((i) => resolved(i).map((l) => textOf(l, i))).join("\n");
    expect(text).not.toMatch(/\b(Do|Re|Mi|Fa|Sol|La|Si)(#|b)\b/);
  });
});
