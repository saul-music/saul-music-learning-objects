#!/usr/bin/env node
// Publica en GitHub Packages (npm.pkg.github.com) los paquetes de `packages/` cuya versión aún no existe.
// Una versión publicada no se sobrescribe: para cambiar un paquete se sube su `version` (artefactos inmutables).
//
// Uso: node scripts/publish-packages.mjs [--dry-run]
// Entorno: NODE_AUTH_TOKEN (en el CI lo pone setup-node con el GITHUB_TOKEN; no se imprime).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const REGISTRY = "https://npm.pkg.github.com";
const dryRun = process.argv.includes("--dry-run");

/** Los paquetes publicables: nombre, versión y carpeta. */
export function listPackages(root = "packages") {
  return readdirSync(root)
    .filter((d) => existsSync(join(root, d, "package.json")))
    .map((d) => ({ dir: join(root, d), ...JSON.parse(readFileSync(join(root, d, "package.json"), "utf8")) }))
    .filter((p) => !p.private);
}

function isPublished(name, version) {
  try {
    const out = execFileSync("npm", ["view", `${name}@${version}`, "version", "--registry", REGISTRY], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return out.trim() === version;
  } catch (err) {
    if (/E404|404 Not Found/.test(String(err.stderr))) return false; // no existe: se publica
    throw err; // cualquier otro error (red, permisos) frena el pipeline
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let published = 0;
  for (const p of listPackages()) {
    if (isPublished(p.name, p.version)) {
      console.log(`= ${p.name}@${p.version} ya está publicada`);
      continue;
    }
    console.log(`+ ${p.name}@${p.version}${dryRun ? " (simulacro)" : ""}`);
    if (!dryRun) execFileSync("npm", ["publish", "--registry", REGISTRY], { cwd: p.dir, stdio: "inherit" });
    published += 1;
  }
  console.log(`${published} paquete(s) ${dryRun ? "por publicar" : "publicados"}`);
}
