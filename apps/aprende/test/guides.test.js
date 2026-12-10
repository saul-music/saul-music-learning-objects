import { describe, expect, it } from "vitest";
import { loadGuides, parseGuides } from "../src/guides.js";

// Datos sintéticos (repo público): nombres de fantasía y números del rango ficticio 555-01xx de Norteamérica.
const item = (extra = {}) => ({
  slug: "alma-prueba", name: "Alma Prueba", photo: "/fotos/guia-alma-prueba-0a1b2c.jpg", bio: "Enseña contrabajo.",
  instruments: ["contrabajo"], whatsapp: "+12025550101", in_songs: true, ...extra,
});
const file = (guides) => ({ format: 1, guides });
const respond = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => (typeof body === "function" ? body() : body) });

describe("guías del sitio (/guides.json)", () => {
  it("normaliza un guía válido y deriva su nombre corto y sus iniciales", () => {
    expect(parseGuides(file([item()]))).toEqual([{
      id: "alma-prueba", name: "Alma Prueba", short: "Alma", initials: "AP", bio: "Enseña contrabajo.",
      instruments: ["contrabajo"], whatsapp: "+12025550101", photo: "/fotos/guia-alma-prueba-0a1b2c.jpg", team: false,
    }]);
  });

  it("descarta lo que no sirve, sin romper el resto", () => {
    const bad = [
      item({ slug: "Mal Slug" }),
      item({ slug: "equipo-acordia" }), // el equipo es una entidad fija de la escuela, no viene en el archivo
      item({ slug: "sin-nombre", name: "  " }),
      item({ slug: "sin-bio", bio: "" }),
      item({ slug: "bio-larga", bio: "x".repeat(1201) }),
      item({ slug: "sin-wa", whatsapp: "12345" }),
      item({ slug: "sin-foto", photo: "https://otro.sitio/foto.jpg" }),
      item({ slug: "sin-inst", instruments: [] }),
      item({ slug: "inst-raro", instruments: ["contrabajo", "arpa"] }),
      "no es un objeto",
      null,
    ];
    const ok = item({ slug: "beto-prueba", name: "Beto Prueba", photo: "/fotos/guia-beto-prueba-9f.jpg", instruments: ["saxo"], whatsapp: "+12025550102" });
    expect(parseGuides(file([...bad, ok])).map((g) => g.id)).toEqual(["beto-prueba"]);
  });

  it("un archivo de otro formato o roto da una lista vacía; un guía repetido sale una vez", () => {
    expect(parseGuides({ format: 2, guides: [item()] })).toEqual([]);
    expect(parseGuides({ guides: [item()] })).toEqual([]);
    expect(parseGuides(null)).toEqual([]);
    expect(parseGuides(file([item(), item({ name: "Otra" })])).map((g) => g.name)).toEqual(["Alma Prueba"]);
  });

  it("los instrumentos quedan en el orden del sitio", () => {
    expect(parseGuides(file([item({ instruments: ["saxo", "teclado"] })]))[0].instruments).toEqual(["teclado", "saxo"]);
  });

  it("cargar nunca lanza: 404, error de red o JSON roto dan una lista vacía", async () => {
    expect(await loadGuides({ fetchImpl: respond(200, file([item()])) })).toHaveLength(1);
    expect(await loadGuides({ fetchImpl: respond(404, {}) })).toEqual([]);
    expect(await loadGuides({ fetchImpl: async () => { throw new TypeError("sin red"); } })).toEqual([]);
    expect(await loadGuides({ fetchImpl: respond(200, () => { throw new SyntaxError("roto"); }) })).toEqual([]);
  });

  it("pide el archivo del mismo origen", async () => {
    let asked = null;
    await loadGuides({ fetchImpl: async (url) => { asked = url; return { ok: false, status: 404 }; } });
    expect(asked).toBe("/guides.json");
  });
});
