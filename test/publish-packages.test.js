import { readdirSync, existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listPackages } from "../scripts/publish-packages.mjs";

describe("paquetes publicables (O32)", () => {
  const packages = listPackages();

  it("lista todos los paquetes de packages/", () => {
    const dirs = readdirSync("packages").filter((d) => existsSync(`packages/${d}/package.json`));
    expect(packages.map((p) => p.name).sort()).toEqual(dirs.map((d) => `@saul-music/${d}`).sort());
  });

  it("todos van a GitHub Packages, en público y con versión", () => {
    for (const p of packages) {
      expect(p.version, p.name).toMatch(/^\d+\.\d+\.\d+$/);
      expect(p.publishConfig, p.name).toEqual({ registry: "https://npm.pkg.github.com", access: "public" });
    }
  });

  // Un rango `^x.y.z` que incluye la versión actual (O36): un arreglo menor del kit no obliga a republicar a quien lo usa.
  const caretIncludes = (range, version) => {
    const m = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range);
    if (!m) return false;
    const [a, b, c] = m.slice(1).map(Number);
    const [x, y, z] = version.split(".").map(Number);
    if (a !== x) return false;
    if (a === 0) return b === y && c <= z; // en 0.x, el número del medio cambia la compatibilidad
    return b < y || (b === y && c <= z);
  };

  it("sabe qué versiones entran en un rango ^", () => {
    expect(caretIncludes("^0.1.0", "0.1.1")).toBe(true);
    expect(caretIncludes("^0.1.0", "0.2.0")).toBe(false);
    expect(caretIncludes("^0.1.2", "0.1.1")).toBe(false);
    expect(caretIncludes("^1.2.0", "1.3.0")).toBe(true);
    expect(caretIncludes("*", "0.1.0")).toBe(false);
  });

  it("las dependencias internas apuntan a versiones publicadas, no a `*`", () => {
    const versions = Object.fromEntries(packages.map((p) => [p.name, p.version]));
    for (const p of packages) {
      for (const [dep, range] of Object.entries(p.dependencies ?? {})) {
        if (!dep.startsWith("@saul-music/")) continue;
        expect(versions[dep], `${p.name} -> ${dep}`).toBeDefined();
        expect(caretIncludes(range, versions[dep]), `${p.name} -> ${dep}: ${range} no incluye ${versions[dep]}`).toBe(true);
      }
    }
  });

  it("ningún paquete trae la app Aprende ni sus lecciones", () => {
    expect(existsSync("apps/aprende")).toBe(false);
    const steps = readFileSync(".github/workflows/pipeline.yml", "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("#"))
      .join("\n");
    expect(steps).not.toMatch(/hosting|workload_identity|id-token|GCP_/i);
  });
});

import { settingsUrl, visibilities } from "../scripts/check-visibility.mjs";

describe("revisar la visibilidad de los paquetes (O32)", () => {
  const reply = (ok, body) => async () => ({ ok, json: async () => body });

  it("lee la visibilidad de cada paquete y llama a la API de la organización", async () => {
    const urls = [];
    const fetchImpl = async (url) => (urls.push(url), { ok: true, json: async () => ({ visibility: url.endsWith("audio") ? "public" : "private" }) });
    const found = await visibilities("saul-music", ["@saul-music/audio", "@saul-music/lo-kit"], { token: "t", fetchImpl });
    expect(found).toEqual({ "@saul-music/audio": "public", "@saul-music/lo-kit": "private" });
    expect(urls[0]).toBe("https://api.github.com/orgs/saul-music/packages/npm/audio");
  });

  it("si la API no deja leer, es `unknown` y no cuenta como privado", async () => {
    const found = await visibilities("saul-music", ["@saul-music/audio"], { token: "t", fetchImpl: reply(false, {}) });
    expect(found["@saul-music/audio"]).toBe("unknown");
  });

  it("el enlace lleva a los ajustes del paquete, sin el scope", () => {
    expect(settingsUrl("saul-music", "@saul-music/lo-kit")).toBe("https://github.com/orgs/saul-music/packages/npm/lo-kit/settings");
  });
});
