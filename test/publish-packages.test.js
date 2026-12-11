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

  it("las dependencias internas apuntan a versiones publicadas, no a `*`", () => {
    const versions = Object.fromEntries(packages.map((p) => [p.name, p.version]));
    for (const p of packages) {
      for (const [dep, range] of Object.entries(p.dependencies ?? {})) {
        if (!dep.startsWith("@saul-music/")) continue;
        expect(versions[dep], `${p.name} -> ${dep}`).toBeDefined();
        expect(range).toBe(`^${versions[dep]}`);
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
