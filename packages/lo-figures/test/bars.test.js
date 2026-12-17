import { describe, expect, it } from "vitest";
import { beatStates, buildBars, scheduleOf } from "../src/index.js";

describe("figura «compases»", () => {
  it("arma compases desde su forma corta, con % y tiempos desiguales", () => {
    const bars = buildBars(["C", ["C", "G"], [["C", 3], ["G", 1]], "%", { parts: ["Am", "F", "C"], meter: 3 }]);
    expect(bars.map((b) => b.slots.map((s) => s.beats))).toEqual([[4], [2, 2], [3, 1], [3, 1], [1, 1, 1]]);
    expect(bars[3].repeat).toBe(true);
    expect(bars[4].meter).toBe(3);
    expect(() => buildBars(["%"])).toThrow();
  });

  it("cada tiempo es golpe, sigue o silencio", () => {
    const [a, b] = buildBars([["C", "_", "G", "."], [["C", 2], [".", 2]]]);
    expect(beatStates(a)).toEqual(["hit", "hold", "hit", "off"]);
    expect(beatStates(b)).toEqual(["hit", "hold", "off", "off"]);
  });

  it("programa los golpes; un arco al inicio alarga el acorde del compás anterior", () => {
    const bars = buildBars([["C", "G"], [["_", 1], ["Am", 3]]]);
    const { events, beats } = scheduleOf(bars);
    expect(beats).toBe(8);
    expect(events).toEqual([
      { at: 0, chord: "C", beats: 2 },
      { at: 2, chord: "G", beats: 3 },
      { at: 5, chord: "Am", beats: 3 },
    ]);
  });

  it("una sección con × 2 suena dos veces seguidas", () => {
    const bars = buildBars(["C", "G"]);
    const { events, beats } = scheduleOf([...bars, ...bars]);
    expect(beats).toBe(16);
    expect(events.map((e) => e.at)).toEqual([0, 4, 8, 12]);
  });
});
