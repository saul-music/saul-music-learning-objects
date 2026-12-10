import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bassRoot, BASS_NOTES, createInstrumentSound, PIANO_NOTES, SOUND_FOLDERS } from "../src/instrument.js";
import { sampleName } from "../src/sampler.js";

/** Sampler falso: anota qué se le pidió y deja simular «sonando». */
function fakeFactory(log) {
  return ({ baseUrl, notes }) => {
    const watchers = new Set();
    let on = false;
    const s = {
      baseUrl, notes,
      preload: () => { log.push(["preload", baseUrl]); return Promise.resolve(); },
      play: (midi, o) => log.push(["play", baseUrl, midi, o]),
      sequence: (midis, o) => log.push(["sequence", baseUrl, midis, o]),
      chord: (midis, o) => log.push(["chord", baseUrl, midis, o]),
      click: () => log.push(["click", baseUrl]),
      isSounding: () => on,
      onSounding: (fn) => { watchers.add(fn); return () => watchers.delete(fn); },
      now: () => 0,
      emit: (value) => { on = value; watchers.forEach((f) => f(value)); },
    };
    log.samplers = [...(log.samplers ?? []), s];
    return s;
  };
}

describe("sonido por instrumento (O30)", () => {
  it("guitarra: la guitarra de nailon de siempre", () => {
    const log = [];
    const s = createInstrumentSound("guitar", { baseUrl: "/s", factory: fakeFactory(log) });
    expect(s.baseUrl).toBe("/s/guitar-nylon");
    expect(createInstrumentSound("otro", { baseUrl: "/s", factory: fakeFactory(log) }).baseUrl).toBe("/s/guitar-nylon");
  });

  it("teclado: piano, con los acordes casi juntos", () => {
    const log = [];
    const s = createInstrumentSound("keyboard", { baseUrl: "/s", factory: fakeFactory(log) });
    s.chord([60, 64, 67], { strum: 0.045, delay: 1 });
    expect(log.at(-1)).toEqual(["chord", "/s/piano", [60, 64, 67], { strum: 0.012, delay: 1 }]);
    s.play(60);
    expect(log.at(-1)[1]).toBe("/s/piano");
  });

  it("bajo: notas y arpegios con el bajo; acordes con la guitarra y la raíz abajo con el bajo", () => {
    const log = [];
    const s = createInstrumentSound("bass", { baseUrl: "/s", factory: fakeFactory(log) });
    s.sequence([33, 37, 40]);
    expect(log.at(-1).slice(0, 3)).toEqual(["sequence", "/s/bass-electric", [33, 37, 40]]);
    s.chord([48, 52, 55], { delay: 0.5 });
    const [guitar, bass] = log.slice(-2);
    expect(guitar.slice(0, 3)).toEqual(["chord", "/s/guitar-nylon", [48, 52, 55]]);
    expect(bass.slice(0, 3)).toEqual(["play", "/s/bass-electric", 36]);
    expect(bass[3].delay).toBe(0.5);
  });

  it("bajo: «sonando» si suena cualquiera de los dos, sin avisos repetidos", () => {
    const log = [];
    const s = createInstrumentSound("bass", { baseUrl: "/s", factory: fakeFactory(log) });
    const seen = [];
    s.onSounding((on) => seen.push(on));
    const [bass, guitar] = log.samplers;
    bass.emit(true); guitar.emit(true); bass.emit(false); guitar.emit(false);
    expect(seen).toEqual([true, false]);
  });

  it("bajo: quien empieza a escuchar mientras algo suena se entera cuando termina", () => {
    const log = [];
    const s = createInstrumentSound("bass", { baseUrl: "/s", factory: fakeFactory(log) });
    const [bass] = log.samplers;
    bass.emit(true); // sonando desde el juego anterior
    const seen = [];
    s.onSounding((on) => seen.push(on));
    bass.emit(false);
    expect(seen).toEqual([false]);
  });

  it("la raíz cae entre E1 y Eb2", () => {
    expect(bassRoot([40, 47, 52])).toBe(28); // E
    expect(bassRoot([55, 59, 62])).toBe(31); // G
    expect(bassRoot([26])).toBe(38); // D bajo E1 sube una octava
    for (let m = 20; m < 90; m++) expect(bassRoot([m])).toBeGreaterThanOrEqual(28), expect(bassRoot([m])).toBeLessThanOrEqual(39);
  });

  it("cada muestra declarada existe en el repo", () => {
    const dir = (key) => fileURLToPath(new URL(`../../../apps/playground/public/samples/${SOUND_FOLDERS[key]}/`, import.meta.url));
    for (const [key, notes] of [["keyboard", PIANO_NOTES], ["bass", BASS_NOTES]]) {
      for (const m of notes) expect(existsSync(`${dir(key)}${sampleName(m)}.mp3`), `${key} ${sampleName(m)}`).toBe(true);
    }
  });

  it("el bajo baja por octavas lo escrito para guitarra o teclado y deja igual lo que ya está en su registro", async () => {
    const { fitBass } = await import("../src/instrument.js");
    expect(fitBass([62, 66, 69, 74])).toEqual([38, 42, 45, 50]);
    expect(fitBass([60])).toEqual([48]);
    expect(fitBass([57, 69])).toEqual([33, 45]);
    expect(fitBass([28, 43, 55])).toEqual([28, 43, 55]);
    expect(fitBass([30, 70])).toEqual([30, 70]); // no cabe bajar sin salirse por abajo: queda igual
  });
});
