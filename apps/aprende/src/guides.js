// Los guías externos publicados, desde el sitio (`/guides.json`, paso 3 del carril de la escuela, C77): el mismo origen, sin sesión y sin llamar a nadie
// más. Son los que el admin publicó con su perfil completo y su autorización (C77, C79); los del equipo no vienen.
// El archivo es un dato no confiable: lo que no sirve se descarta sin registrar nada de la persona, y si el archivo falla
// la escuela queda con el Equipo Acordia. Nunca lanza.
import { INSTRUMENTS, TEAM } from "./school.js";

const FORMAT = 1;
const MAX_GUIDES = 100;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHONE = /^\+[1-9][0-9]{7,14}$/;
const PHOTO = /^\/fotos\/guia-[a-z0-9-]+\.jpg$/;

const text = (x, max) => (typeof x === "string" && x.trim().length > 0 && x.trim().length <= max ? x.trim() : null);

function guide(item) {
  if (!item || typeof item !== "object") return null;
  const id = typeof item.slug === "string" && SLUG.test(item.slug) && item.slug !== TEAM.id ? item.slug : null;
  const name = text(item.name, 100);
  const bio = text(item.bio, 1200);
  const whatsapp = typeof item.whatsapp === "string" && PHONE.test(item.whatsapp) ? item.whatsapp : null;
  const photo = typeof item.photo === "string" && PHOTO.test(item.photo) ? item.photo : null;
  const raw = Array.isArray(item.instruments) ? item.instruments : [];
  const instruments = INSTRUMENTS.filter((x) => raw.includes(x));
  if (!id || !name || !bio || !whatsapp || !photo || !instruments.length || raw.length !== instruments.length) return null;
  const words = name.split(/\s+/);
  return {
    id,
    name,
    short: words[0],
    initials: words.slice(0, 2).map((w) => w[0]).join("").toUpperCase(),
    bio,
    instruments,
    whatsapp,
    photo,
    team: false,
  };
}

/** Los guías válidos de un `guides.json` ya leído, en el orden en que vienen (el sitio los ordena por nombre). */
export function parseGuides(data) {
  if (!data || typeof data !== "object" || data.format !== FORMAT || !Array.isArray(data.guides)) return [];
  const seen = new Set();
  const out = [];
  for (const item of data.guides.slice(0, MAX_GUIDES)) {
    const g = guide(item);
    if (g && !seen.has(g.id)) {
      seen.add(g.id);
      out.push(g);
    }
  }
  return out;
}

/** Lee `/guides.json` del sitio. Ante cualquier problema, una lista vacía (la escuela queda con el equipo). */
export async function loadGuides({ fetchImpl = (...a) => fetch(...a), url = "/guides.json" } = {}) {
  try {
    const response = await fetchImpl(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return [];
    return parseGuides(await response.json());
  } catch {
    return [];
  }
}
