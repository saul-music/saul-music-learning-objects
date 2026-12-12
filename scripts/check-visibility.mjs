#!/usr/bin/env node
// Revisa que todos los paquetes publicados sean públicos (O32). GitHub Packages crea cada paquete nuevo como privado y la API
// no permite cambiarlo: la persona debe hacerlo en la web una vez por paquete. Si alguno sigue privado, el pipeline falla con
// el enlace directo, para que el site (que los instala con su GITHUB_TOKEN) no se rompa sin aviso.
//
// Uso: node scripts/check-visibility.mjs
// Entorno: GITHUB_TOKEN (con `packages: read`), GITHUB_REPOSITORY_OWNER (la organización).
import { listPackages } from "./publish-packages.mjs";

const API = "https://api.github.com";

/** El enlace de ajustes de un paquete, donde está «Change visibility». */
export const settingsUrl = (org, name) => `https://github.com/orgs/${org}/packages/npm/${name.replace(/^@[^/]+\//, "")}/settings`;

/** Visibilidad de cada paquete: `public`, `private` o `unknown` si la API no deja leerla (no es un error del paquete). */
export async function visibilities(org, names, { token, fetchImpl = fetch } = {}) {
  const out = {};
  for (const name of names) {
    const short = name.replace(/^@[^/]+\//, "");
    const response = await fetchImpl(`${API}/orgs/${org}/packages/npm/${encodeURIComponent(short)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    });
    out[name] = response.ok ? (await response.json()).visibility : "unknown";
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const org = process.env.GITHUB_REPOSITORY_OWNER ?? "saul-music";
  const names = listPackages().map((p) => p.name);
  const found = await visibilities(org, names, { token: process.env.GITHUB_TOKEN });
  const privates = names.filter((n) => found[n] === "private");
  const unknown = names.filter((n) => found[n] === "unknown");
  if (unknown.length) console.log(`::warning::No se pudo leer la visibilidad de ${unknown.length} paquete(s): ${unknown.join(", ")}`);
  if (privates.length) {
    for (const n of privates) console.log(`::error::${n} es privado. Hazlo público: ${settingsUrl(org, n)} (Danger Zone → Change visibility)`);
    process.exit(1);
  }
  console.log(`${names.length - unknown.length} paquete(s) públicos`);
}
