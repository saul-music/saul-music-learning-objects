import { describe, expect, it } from "vitest";
import { floorOf, MIN_TARGET, shrinkPlan, smallestSide } from "../src/fit.js";

describe("shrinkPlan", () => {
  it("no cambia nada si no sobra alto", () => {
    expect(shrinkPlan(0, [{ h: 300, floor: 100 }])).toEqual([300]);
  });

  it("quita lo que sobra a una sola figura", () => {
    expect(shrinkPlan(120, [{ h: 400, floor: 100 }])).toEqual([280]);
  });

  it("reparte en proporción al alto de cada figura", () => {
    const [a, b] = shrinkPlan(90, [{ h: 200, floor: 0 }, { h: 100, floor: 0 }]);
    expect(a).toBeCloseTo(140);
    expect(b).toBeCloseTo(70);
  });

  it("no baja de su piso, y lo que una no cede lo ceden las demás", () => {
    const [a, b] = shrinkPlan(150, [{ h: 200, floor: 180 }, { h: 200, floor: 0 }]);
    expect(a).toBe(180);
    expect(b).toBeCloseTo(70);
  });

  it("si todas llegan a su piso, se queda ahí aunque no quepa", () => {
    expect(shrinkPlan(500, [{ h: 300, floor: 200 }, { h: 100, floor: 80 }])).toEqual([200, 80]);
  });
});

describe("floorOf", () => {
  it("una figura que se toca baja hasta que su lugar más chico mide 24 px", () => {
    // Lugares de 48 px: la figura puede quedar en la mitad.
    expect(floorOf(400, 48)).toBe(200);
    expect((400 * MIN_TARGET) / 48).toBe(200);
  });

  it("si sus lugares ya miden menos de 24 px, no se achica", () => {
    expect(floorOf(300, 20)).toBe(300);
  });

  it("una figura que solo se mira baja hasta el 40 % o 64 px", () => {
    expect(floorOf(400, null)).toBe(160);
    expect(floorOf(100, null)).toBe(64);
    expect(floorOf(50, null)).toBe(50);
  });
});

describe("smallestSide", () => {
  const box = (left, top, width, height) => ({ left, top, width, height });

  it("teclas juntas cuentan por su lado menor", () => {
    expect(smallestSide([box(0, 0, 30, 90), box(30, 0, 30, 90)])).toBe(30);
  });

  it("un círculo con vecinos algo más lejos cuenta por la distancia al más cercano", () => {
    // Círculos de 38 cada 44 (el mástil vertical): cuenta 44.
    expect(smallestSide([box(0, 0, 38, 38), box(44, 0, 38, 38), box(0, 50, 38, 38)])).toBe(44);
  });

  it("un lugar chico y aislado cuenta hasta una vez y media su lado", () => {
    expect(smallestSide([box(0, 0, 20, 20), box(200, 0, 20, 20)])).toBe(30);
  });

  it("toma el peor lugar de todos", () => {
    expect(smallestSide([box(0, 0, 20, 20), box(22, 0, 20, 20), box(200, 0, 60, 60)])).toBe(22);
  });

  it("sin lugares, nada", () => {
    expect(smallestSide([])).toBe(null);
  });
});
