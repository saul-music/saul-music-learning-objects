// Direcciones de Aprende (lógica pura). La escuela es pública; las rutas y sus lecciones piden cuenta (C77).
//
//   #/                     portada: el instrumento, las rutas, las clases y los guías (O29)
//   #/ficha/<instrumento>  la ficha de los guías de un instrumento sin rutas (saxo)
//   #/guias                quienes enseñan; #/guias/<id> lleva a la tarjeta de uno
//   #/<ruta>               el mapa de una ruta (basico, intermedio): las mismas direcciones de siempre, para que
//   #/<ruta>/<lección>     «Mi cuenta», «Aprende teoría» y «Continuar» del sitio sigan sirviendo

const SCHOOL = { ficha: "ficha", guias: "guides" };

/** @returns {{ view: "home" | "ficha" | "guides" | "path" | "lesson", id?: string | null, path?: string, lesson?: string }} */
export function parseRoute(hash) {
  const [first = "", second = ""] = String(hash ?? "").replace(/^#\/?/, "").split(/[?]/)[0].split("/");
  if (!first) return { view: "home" };
  const view = SCHOOL[first];
  if (view) return { view, id: second || null };
  return second ? { view: "lesson", path: first, lesson: second } : { view: "path", path: first };
}

/** Lo que pide cuenta: las rutas y sus lecciones. */
export const needsAccount = (route) => route.view === "path" || route.view === "lesson";

/** La pestaña de la escuela que corresponde: Guías o Escuela. */
export const tabOf = (route) => (route.view === "guides" ? "guias" : "escuela");
