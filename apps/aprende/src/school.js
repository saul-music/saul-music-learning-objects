// La escuela, Acordia Aprende (C77, O29): instrumentos, guías y fichas, armados con lo publicado. Lógica pura.
//
// - Se aprende con guitarra, teclado o bajo (O30): la persona elige su instrumento en la portada y las rutas Básico e
//   Intermedio, con sus juegos, se adaptan a él. El avance es uno solo para los tres.
// - Las clases de cada instrumento son de sus guías publicados. El Equipo Acordia es una entidad fija: quienes lo forman
//   tienen perfil privado y no vienen en `/guides.json` (C79). Da guitarra y teclado; las clases se le piden por correo y
//   día, hora y plataforma se acuerdan caso a caso. Un instrumento sin guías publicados no muestra nada sobre clases.
// - Un instrumento que no está entre los de las rutas (saxo) es la ficha de sus guías.
// - Nada se escribe a mano por guía: al publicar a uno aparecen sus clases o su ficha y los textos que nombran instrumentos.

export const TEAM_EMAIL = "contacto@acordia.io";

/** Los instrumentos que acepta el sitio en `guides.json` (S153), en este orden. */
export const INSTRUMENTS = ["guitarra", "teclado", "bajo", "contrabajo", "saxo"];

export const TEAM = Object.freeze({
  id: "equipo-acordia", // el mismo identificador que usa el sitio para el equipo (S153)
  name: "Equipo Acordia",
  short: "el equipo",
  ref: "el equipo de Acordia",
  initials: "A",
  instruments: ["guitarra", "teclado"],
  team: true,
  photo: null,
  bio: null,
  whatsapp: null,
});

/**
 * Los instrumentos de las rutas, en el orden del selector. `instrument` es el identificador de los juegos (O30) e
 * `instruments`, los del sitio cuyos guías dan esas clases (el bajo incluye el contrabajo).
 */
export const COURSES = [
  { id: "guitarra", instrument: "guitar", title: "Guitarra", lower: "guitarra", el: "la guitarra", al: "a la guitarra", instruments: ["guitarra"], hint: "El mástil de seis cuerdas y las formas de los acordes." },
  { id: "teclado", instrument: "keyboard", title: "Teclado", lower: "teclado", el: "el teclado", al: "al teclado", instruments: ["teclado"], hint: "Las teclas y los acordes en el teclado." },
  { id: "bajo", instrument: "bass", title: "Bajo", lower: "bajo", el: "el bajo", al: "al bajo", instruments: ["bajo", "contrabajo"], hint: "El mástil de cuatro cuerdas y los arpegios." },
];

/** El instrumento de las rutas por su identificador de juego («keyboard») o del sitio («teclado»). */
export const courseOf = (id) => COURSES.find((c) => c.instrument === id || c.id === id) ?? null;

/** Instrumentos que no están entre los de las rutas: cada uno es una ficha de sus guías. */
export const FICHAS = [
  { id: "saxo", title: "Saxo", lower: "saxo", el: "el saxo", al: "al saxo", instruments: ["saxo"] },
];

const shares = (a, b) => a.some((x) => b.includes(x));

/**
 * La escuela publicada: el equipo y los guías externos (`guides`, ya validados). `courses` son los instrumentos de las
 * rutas que tienen guías (para las clases); `fichas`, los otros instrumentos con guías.
 */
export function buildSchool(guides = []) {
  const all = [TEAM, ...guides];
  const courses = COURSES.map((c) => ({ ...c, guides: all.filter((g) => shares(g.instruments, c.instruments)) })).filter((c) => c.guides.length);
  const fichas = FICHAS.map((f) => ({ ...f, guides: guides.filter((g) => shares(g.instruments, f.instruments)) })).filter((f) => f.guides.length);
  return {
    guides: all,
    courses,
    fichas,
    /** Las clases de un instrumento de las rutas (por su identificador de juego o del sitio), o null si no tiene guías. */
    course: (id) => courses.find((c) => c.id === id || c.instrument === id) ?? null,
    ficha: (id) => fichas.find((f) => f.id === id) ?? null,
    guide: (id) => all.find((g) => g.id === id) ?? null,
    coursesOf: (g) => courses.filter((c) => c.guides.includes(g)),
    fichasOf: (g) => fichas.filter((f) => f.guides.includes(g)),
  };
}

// --- textos que se arman con la lista

export const joinList = (xs, word) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} ${word} ${xs[xs.length - 1]}` : xs[0] ?? "");
export const andList = (xs) => joinList(xs, "y");
export const orList = (xs) => joinList(xs, "o");
export const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

/** «Guitarra y teclado», «Contrabajo». */
export const instrumentsLabel = (g) => cap(andList(g.instruments));

/** Cómo se nombra a un guía en una frase: «el equipo de Acordia», «Ana». */
export const refOf = (g) => (g.team ? g.ref : g.name);

// --- contacto: el equipo por correo (E8); cada guía externo por su WhatsApp, con su autorización (C77)

/** Correo al equipo con el asunto según el instrumento (o general, sin instrumento). */
export function teamMailto(course = null) {
  const subject = course ? `Clases de ${course.lower} · Acordia Aprende` : "Clases con el equipo · Acordia Aprende";
  const body = course
    ? `Hola, estoy aprendiendo ${course.lower} en Acordia Aprende y quiero consultar por clases.`
    : "Hola, vi Acordia Aprende y quiero consultar por clases.";
  return `mailto:${TEAM_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** WhatsApp de un guía externo, con un saludo según de dónde viene la persona (`{ course }`, `{ ficha }` o nada). */
export function whatsappHref(guide, { course = null, ficha = null } = {}) {
  const text = ficha
    ? `Hola, vi tu curso de ${ficha.lower} en Acordia Aprende`
    : course
      ? `Hola, estoy aprendiendo ${course.lower} en Acordia Aprende`
      : "Hola, vi tu perfil en Acordia Aprende";
  return `https://wa.me/${guide.whatsapp.slice(1)}?text=${encodeURIComponent(text)}`;
}
