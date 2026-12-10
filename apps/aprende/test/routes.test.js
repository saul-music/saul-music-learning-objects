import { describe, expect, it } from "vitest";
import { needsAccount, parseRoute, tabOf } from "../src/routes.js";

describe("direcciones de Aprende", () => {
  it("la escuela: portada, fichas y guías; ya no hay páginas de curso (O29)", () => {
    expect(parseRoute("")).toEqual({ view: "home" });
    expect(parseRoute("#/")).toEqual({ view: "home" });
    expect(parseRoute("#/ficha/saxo")).toEqual({ view: "ficha", id: "saxo" });
    expect(parseRoute("#/guias")).toEqual({ view: "guides", id: null });
    expect(parseRoute("#/guias/equipo-acordia")).toEqual({ view: "guides", id: "equipo-acordia" });
    expect(parseRoute("#/curso/teclado")).toEqual({ view: "lesson", path: "curso", lesson: "teclado" }); // no existe: «No encontramos esa ruta»
  });

  it("las rutas y sus lecciones conservan las direcciones de siempre", () => {
    expect(parseRoute("#/basico")).toEqual({ view: "path", path: "basico" });
    expect(parseRoute("#/intermedio/cejilla-en-movimiento")).toEqual({ view: "lesson", path: "intermedio", lesson: "cejilla-en-movimiento" });
    expect(parseRoute("#basico")).toEqual({ view: "path", path: "basico" });
  });

  it("solo las rutas y las lecciones piden cuenta (C77)", () => {
    expect(["#/", "#/ficha/saxo", "#/guias", "#/guias/x"].map((h) => needsAccount(parseRoute(h)))).toEqual([false, false, false, false]);
    expect(needsAccount(parseRoute("#/basico"))).toBe(true);
    expect(needsAccount(parseRoute("#/basico/do-es-c"))).toBe(true);
  });

  it("la pestaña activa", () => {
    expect(tabOf(parseRoute("#/guias/x"))).toBe("guias");
    expect(tabOf(parseRoute("#/"))).toBe("escuela");
    expect(tabOf(parseRoute("#/basico"))).toBe("escuela");
  });
});
