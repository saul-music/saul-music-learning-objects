import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("marca de agua (O48)", () => {
  const quiz = readFileSync(new URL("../src/quiz.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/kit.css", import.meta.url), "utf8");

  it("el marco común de los juegos dibuja la marca con la licencia y el uso", () => {
    expect(quiz).toContain('"lo-mark"');
    expect(quiz).toContain("© Acordia");
    expect(quiz).toContain("CC BY 4.0");
    expect(quiz).toContain("uso pedagógico");
    expect(quiz).toContain("creativecommons.org/licenses/by/4.0");
    expect(quiz).toContain("bg, screen, mark)");
  });

  it("la marca va pegada al borde inferior y deja su lugar en el relleno", () => {
    expect(css).toMatch(/\.lo-mark \{[^}]*position: absolute[^}]*bottom: 0/);
    expect(css).toMatch(/\.lo-game--fit \{[^}]*padding: \.6rem \.7rem 1\.15rem/);
  });

  it("todo juego pasa por el marco común (createShell)", () => {
    const games = readFileSync(new URL("../src/choice-quiz.js", import.meta.url), "utf8");
    expect(games).toContain("createShell(");
  });
});
