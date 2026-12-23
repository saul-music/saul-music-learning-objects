// Cada pregunta cabe en la pantalla (C88, O40). Cuando quien aloja el juego le da un alto fijo (`data-lo-fit` en el
// contenedor, como la pantalla completa de Aprende), el marcador, la tarjeta, la figura, las alternativas y la barra de
// abajo se reparten ese alto. Lo que no cabe se le quita a las figuras (el mástil, el teclado, los diagramas), que se
// achican sin deformarse. Una figura que se toca no baja de un lugar de 24 px (el mínimo de WCAG para tocar): si con eso
// tampoco cabe, el juego se desplaza, que es la excepción.

/** Lado mínimo, en px, de un lugar que se toca (WCAG 2.5.8). */
export const MIN_TARGET = 24;

/** Una figura que solo se mira no baja de esta fracción de su alto ni de este alto en px. */
const VIEW_FLOOR = { ratio: 0.4, px: 64 };

/**
 * Cuánto alto le toca a cada figura para quitar `over` px entre todas, en proporción a su alto y sin bajar de su piso.
 * Lo que una figura no puede ceder (llegó a su piso) lo ceden las demás.
 * @param {number} over  px que sobran (si no sobra nada, todo queda igual)
 * @param {{ h: number, floor: number }[]} figures  alto actual y alto mínimo de cada figura
 * @returns {number[]} el alto nuevo de cada figura
 */
export function shrinkPlan(over, figures) {
  const heights = figures.map((f) => f.h);
  let left = over;
  for (let pass = 0; pass < figures.length && left > 0.5; pass++) {
    const free = figures.map((f, i) => (heights[i] > f.floor ? i : -1)).filter((i) => i >= 0);
    const total = free.reduce((s, i) => s + heights[i], 0);
    if (!total) break;
    let taken = 0;
    for (const i of free) {
      const want = (left * heights[i]) / total;
      const next = Math.max(figures[i].floor, heights[i] - want);
      taken += heights[i] - next;
      heights[i] = next;
    }
    left -= taken;
  }
  return heights;
}

/**
 * Piso de una figura: si tiene lugares que se tocan, el alto con que el más chico queda en `MIN_TARGET`; si solo se
 * mira, una fracción de su alto.
 * @param {number} h  alto actual de la figura
 * @param {number | null} smallestTarget  lado menor del lugar más chico que se toca, en px (null si no se toca)
 */
export function floorOf(h, smallestTarget) {
  if (smallestTarget) return Math.min(h, (h * MIN_TARGET) / smallestTarget);
  return Math.min(h, Math.max(VIEW_FLOOR.px, h * VIEW_FLOOR.ratio));
}

// Lugares que se tocan dentro de una figura: el mástil (`.target`) y el teclado (`.is-target`).
const TARGETS = ".target, .is-target";
// Las figuras que pueden achicarse: los dibujos de la pregunta y los de las alternativas. Un ícono no cuenta.
const FIGURES = ".lo-stage svg";
const MIN_FIGURE = 48;

/**
 * El lado del lugar más chico que se toca, en px. Un lugar más chico que su vecindad cuenta por la distancia a su vecino más
 * cercano: es la excepción de espaciado de WCAG 2.5.8 (un círculo de 24 px en cada uno no toca al de al lado). Así cuenta
 * el traste del mástil, cuyo círculo es más chico que su casilla. Hasta una vez y media su lado: un lugar muy chico y
 * aislado no se deja achicar tanto que cueste acertarle.
 */
export function smallestSide(boxes) {
  const centers = boxes.map((b) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 }));
  let min = Infinity;
  boxes.forEach((b, i) => {
    let near = Infinity;
    centers.forEach((c, j) => { if (j !== i) near = Math.min(near, Math.hypot(c.x - centers[i].x, c.y - centers[i].y)); });
    const side = Math.min(b.width, b.height);
    min = Math.min(min, Math.max(side, Math.min(Number.isFinite(near) ? near : 0, side * 1.5)));
  });
  return Number.isFinite(min) ? min : null;
}

function smallestTarget(node) {
  if (node.closest?.(".is-locked")) return null; // en la prueba, la figura ya respondida no se toca: puede achicarse más
  const boxes = [...node.querySelectorAll(TARGETS)].map((t) => t.getBoundingClientRect()).filter((r) => r.width && r.height);
  return boxes.length ? smallestSide(boxes) : null;
}

/** Alto disponible dentro del escenario (sin su relleno). */
function available(root) {
  const cs = getComputedStyle(root);
  return root.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
}

/**
 * Ajusta la pantalla de la pregunta al alto del escenario: primero suelta las figuras y, si sobra alto, las achica.
 * @param {HTMLElement} root  el escenario (`.lo-game--fit`, de alto fijo)
 * @param {HTMLElement} screen  la pantalla de la pregunta
 * @returns {number} px que aún sobran (0 si cabe; más que 0, la excepción: el juego se desplaza)
 */
export function fitScreen(root, screen) {
  screen.classList.remove("is-tight");
  const figures = [...screen.querySelectorAll(FIGURES)];
  for (const f of figures) f.style.maxHeight = "";
  const big = figures.filter((f) => f.getBoundingClientRect().height >= MIN_FIGURE);
  let over = shrinkFigures(root, screen, big);
  // Si las figuras ya no ceden, la pregunta se aprieta (tarjeta, alternativas, comentario y espacios más chicos; ver kit.css)
  // y las figuras se ajustan de nuevo.
  if (over > 0.5) {
    screen.classList.add("is-tight");
    for (const f of big) f.style.maxHeight = "";
    over = shrinkFigures(root, screen, big);
  }
  return Math.max(0, over);
}

/** Achica las figuras hasta que la pantalla cabe o llegan a su piso; devuelve los px que aún sobran. */
function shrinkFigures(root, screen, big) {
  let over = screen.offsetHeight - available(root);
  // Pocas vueltas: las figuras lado a lado bajan menos de lo que ceden; cada vuelta mide de nuevo.
  for (let pass = 0; pass < 4 && over > 0.5 && big.length; pass++) {
    const specs = big.map((f) => {
      const h = f.getBoundingClientRect().height;
      return { h, floor: floorOf(h, smallestTarget(f)) };
    });
    const next = shrinkPlan(over, specs);
    if (next.every((h, i) => h >= specs[i].h - 0.5)) break; // ya no se puede achicar más
    next.forEach((h, i) => { big[i].style.maxHeight = `${Math.floor(h)}px`; });
    over = screen.offsetHeight - available(root);
  }
  return over;
}
