import { describe, expect, it } from "vitest";
import { PATHS } from "../src/lessons/index.js";
import { andList, buildSchool, COURSES, courseOf, instrumentsLabel, orList, TEAM, TEAM_EMAIL, teamMailto, whatsappHref } from "../src/school.js";

// Guías sintéticos (repo público): nombres de fantasía y números del rango ficticio 555-01xx de Norteamérica.
const guide = (id, instruments, extra = {}) => ({
  id, name: `${id[0].toUpperCase()}${id.slice(1)} Prueba`, short: id, initials: "XP", bio: "Bio de prueba.",
  instruments, whatsapp: "+12025550101", photo: `/fotos/guia-${id}-abc123.jpg`, team: false, ...extra,
});

describe("la escuela se arma con lo publicado (C77)", () => {
  it("al partir, solo el equipo: clases de guitarra y teclado, nada sobre clases de bajo y sin fichas", () => {
    const school = buildSchool([]);
    expect(school.guides).toEqual([TEAM]);
    expect(school.courses.map((c) => c.id)).toEqual(["guitarra", "teclado"]);
    expect(school.courses.every((c) => c.guides.length === 1 && c.guides[0] === TEAM)).toBe(true);
    expect(school.fichas).toEqual([]);
    expect(school.course("bajo")).toBeNull();
    expect(school.course("bass")).toBeNull();
    expect(school.course("keyboard").id).toBe("teclado");
    expect(school.ficha("saxo")).toBeNull();
  });

  it("un guía de contrabajo hace aparecer las clases de bajo; uno de saxo, la ficha de saxo", () => {
    const bajo = guide("alma", ["contrabajo"]);
    const saxo = guide("beto", ["saxo"]);
    const school = buildSchool([bajo, saxo]);
    expect(school.courses.map((c) => c.id)).toEqual(["guitarra", "teclado", "bajo"]);
    expect(school.course("bajo").guides).toEqual([bajo]);
    expect(school.fichas.map((f) => f.id)).toEqual(["saxo"]);
    expect(school.ficha("saxo").guides).toEqual([saxo]);
    expect(school.coursesOf(bajo).map((c) => c.id)).toEqual(["bajo"]);
    expect(school.fichasOf(saxo).map((f) => f.id)).toEqual(["saxo"]);
    expect(school.guide("alma")).toBe(bajo);
    expect(school.guide("equipo-acordia")).toBe(TEAM);
  });

  it("un guía externo de guitarra se suma a las clases de guitarra junto al equipo, sin crear una ficha", () => {
    const g = guide("cata", ["guitarra"]);
    const school = buildSchool([g]);
    expect(school.course("guitarra").guides).toEqual([TEAM, g]);
    expect(school.fichas).toEqual([]);
  });

  it("los tres instrumentos del selector existen siempre, con o sin guías (O30)", () => {
    expect(COURSES.map((c) => [c.id, c.instrument])).toEqual([["guitarra", "guitar"], ["teclado", "keyboard"], ["bajo", "bass"]]);
    expect(courseOf("bass").id).toBe("bajo");
    expect(courseOf("teclado").instrument).toBe("keyboard");
    expect(courseOf("saxo")).toBeNull();
  });
});

describe("textos que salen de la lista", () => {
  it("une con «y» u «o» y nombra los instrumentos de cada guía", () => {
    expect(andList(["guitarra"])).toBe("guitarra");
    expect(orList(["guitarra", "teclado"])).toBe("guitarra o teclado");
    expect(andList(["guitarra", "teclado", "bajo"])).toBe("guitarra, teclado y bajo");
    expect(instrumentsLabel(TEAM)).toBe("Guitarra y teclado");
    expect(instrumentsLabel(guide("alma", ["contrabajo"]))).toBe("Contrabajo");
  });

  it("ya no hay lecciones marcadas «De guitarra»: cada una se adapta al instrumento (O30)", () => {
    expect(PATHS.flatMap((p) => p.lessons.filter((l) => "guitar" in l))).toEqual([]);
    expect(PATHS.filter((p) => "guitarDiagrams" in p)).toEqual([]);
  });
});

describe("contacto", () => {
  it("al equipo, por correo con el asunto según el instrumento (E8)", () => {
    const teclado = buildSchool([]).course("teclado");
    const href = teamMailto(teclado);
    expect(href.startsWith(`mailto:${TEAM_EMAIL}?`)).toBe(true);
    const params = new URLSearchParams(href.split("?")[1]);
    expect(params.get("subject")).toBe("Clases de teclado · Acordia Aprende");
    expect(params.get("body")).toBe("Hola, estoy aprendiendo teclado en Acordia Aprende y quiero consultar por clases.");
    expect(new URLSearchParams(teamMailto().split("?")[1]).get("subject")).toBe("Clases con el equipo · Acordia Aprende");
    expect(href).not.toMatch(/ /); // todo codificado
  });

  it("a un guía externo, por WhatsApp con un saludo según de dónde viene", () => {
    const g = guide("beto", ["saxo"]);
    const school = buildSchool([g]);
    const text = (href) => new URL(href).searchParams.get("text");
    expect(whatsappHref(g).startsWith("https://wa.me/12025550101?")).toBe(true);
    expect(text(whatsappHref(g, { ficha: school.ficha("saxo") }))).toBe("Hola, vi tu curso de saxo en Acordia Aprende");
    expect(text(whatsappHref(g))).toBe("Hola, vi tu perfil en Acordia Aprende");
    const a = guide("alma", ["bajo"]);
    expect(text(whatsappHref(a, { course: buildSchool([a]).course("bajo") }))).toBe("Hola, estoy aprendiendo bajo en Acordia Aprende");
  });
});

describe("solo se juega en Aprende, con cuenta (O31)", () => {
  it("ningún archivo de Aprende enlaza al playground ni ofrece juegos libres", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const dir = new URL("../src/", import.meta.url);
    const files = readdirSync(dir, { recursive: true }).filter((f) => /\.(js|css)$/.test(f));
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    for (const text of [html, ...files.map((f) => readFileSync(new URL(f, dir), "utf8"))]) {
      expect(text).not.toMatch(/github\.io|juegos libres|solo quieres jugar/i);
    }
  });
});
