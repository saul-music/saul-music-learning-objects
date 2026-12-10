// Servidor falso para revisar las lecciones en local (`npm run dev:preview`). No guarda nada: todo vive en memoria.
export function previewApi() {
  const saved = {};
  return {
    saveContinue: async () => ({}),
    saveResult: async ({ points, stars }) => ({ points, stars, plays: (saved.plays = (saved.plays ?? 0) + 1) }),
    consent: async () => ({ accepted: 1, current: 1 }),
    progress: async () => ({}),
  };
}

/**
 * Guías inventados para la vista previa (`?guias=prueba`): muestran el curso de bajo y la ficha de saxo que aparecen al
 * publicar guías externos. Repo público: nombres de fantasía y números del rango ficticio 555-01xx de Norteamérica.
 */
export function previewGuides() {
  return [
    { id: "alma-prueba", name: "Alma Prueba", short: "Alma", initials: "AP", bio: "Guía inventada para la vista previa: enseña contrabajo.", instruments: ["contrabajo"], whatsapp: "+12025550101", photo: null, team: false },
    { id: "beto-prueba", name: "Beto Prueba", short: "Beto", initials: "BP", bio: "Guía inventado para la vista previa: enseña saxo.", instruments: ["saxo"], whatsapp: "+12025550102", photo: null, team: false },
  ];
}
