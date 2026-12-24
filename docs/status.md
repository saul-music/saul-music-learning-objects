# Estado de saul-music-learning-objects

> Registro vivo. Última actualización: 2026-12-24 («Arma el acorde» por nota y con «Pista», O60; local); antes, 2026-12-23 (diagrama de acorde en iPhone, O59; en PR); antes, 2026-12-23 (prueba de curso, O58); antes, 2026-12-18 (lección 8 del Intermedio: «Tensiones» se arma tocando, sin la 5ª, O55; en PR); antes, 2026-12-16 (lección 10 del Básico: «Lee los compases» se dicta de oído, O47); antes, 2026-12-16 (lección 9 del Básico: «Disminuidos y aumentados» se mueve en tu instrumento, O45); antes, 2026-12-16 (lección 8 del Básico: «Acordes de quinta» se arma en tu instrumento, O44); antes, 2026-12-16 (lección 7 del Básico: «Manos de acorde» se arma en tu instrumento y con cejilla, O43); antes, 2026-12-16 (lección 6 del Básico: «Luz y sombra» con el oído y tu instrumento, O42); antes, 2026-12-16 (lección 5 del Básico: «Escalera del acorde» en tu instrumento, O41); antes, 2026-12-16 (cada pregunta de un juego cabe en la pantalla, O40); antes, 2026-12-16 (lección 4 del Básico: «Eco en el mástil» por todo el mástil y en tres preguntas, O39); antes, 2026-12-16 (lecciones 2 y 3 del Básico: «Ladrillos de la armonía» y «Enarmonía», O38); antes, 2026-12-16 («Do es C» se juega en tu instrumento, O37); antes, 2026-12-15 (la «A» de una tabla es nota y un arreglo del kit no obliga a republicar todo, O36); antes, 2026-12-15 (el instrumento dibujado y tocable en `@saul-music/instruments`, O35); antes, 2026-12-15 (lo pedido junto suena junto y las muestras se bajan antes, O34); antes, 2026-12-14 (el ligado de «Lee los compases» es solo su arco, O33); antes, 2026-12-11 (la librería pública publica sus paquetes en GitHub Packages y Aprende se va al site, O32, en producción, PR #28); antes, 2026-12-10 (Aprende como escuela con una portada y el instrumento como dato de entrada de juegos y lecciones: guitarra, teclado y bajo, O29 y O30; sin juegos libres ni playground público, O31); antes, 2026-12-03 (vigilancia del reloj y recuperación del audio en Aprende, O28); antes, 2026-12-03 (`resume()` en cada gesto en Aprende, a prueba, O27); antes, 2026-12-02 (panel de diagnóstico de audio en Aprende con `?debug=audio`, O26); antes, 2026-11-24 (ruta Intermedio con diez lecciones y diez juegos, identidad por ruta y fondo animado, O24; antes, «Lee la partitura» archivado y «Lee los compases» en su lugar, O23; antes, path básico a diez lecciones, camino visual y el doble de tiempo, O22; antes, seis diapositivas por lección y pregunta centrada en el teléfono, O21).

## Paso actual

- **«Arma el acorde» sin pista de entrada y por nota (O60; `lo-chord-shapes` y `lo-power-chords` 0.2.3; en local, rama `feat/lote-c104`, sin push por C104):** cualquier forma con las notas del acorde vale (G `3 2 0 0 0 3` y `3 2 0 0 3 3`); la ayuda es un botón «Pista», a pedido. 559 pruebas; probado en el playground en Chromium y WebKit, con «Acordes de quinta» tocado de punta a punta en guitarra, bajo y teclado. **Falta:** iPhone real y que Aprende pida `^0.2.3` al integrar.
- **El diagrama de acorde no se veía en iPhone (O59; `lo-chord-shapes` y `lo-power-chords` 0.2.2; en PR):** en la pantalla completa de Aprende, WebKit dejaba el diagrama en 0 × 0 px
  («Manos de acorde» y «Acordes de quinta» en guitarra). Arreglado con un ancho explícito. **Verificado:** reproducido y corregido en WebKit; recorrido de las tres pruebas de curso
  en los tres instrumentos (19 o 20 de 20 pantallas) sin figuras de tamaño 0; 556 pruebas. **Falta:** que Aprende suba a 0.2.2 y comprobarlo en un iPhone real.
- **Prueba de curso (O58; `lo-kit` 0.1.6; en PR):** 20 preguntas, 2 de cada lección, 14 aprueban; `mountCourseTest` encadena los juegos y avisa con `lo:course-result`. Reemplaza el modo prueba
  por lección (O57) y corrige que sus preguntas de oído quedaban sin sonido. **Aprende no debe subir a 0.1.6 sin la entrega 2 de C101.** **Pendiente (no comprobado):** oído, celular real y Firefox.
- **Paquete `lo-figures` y marca de agua (O48; en producción desde 2026-12-16 (PR #35)):** figuras de diapositiva como paquete público sin contenido; franja «© Acordia · CC BY 4.0 · uso pedagógico» en el marco de todo juego (`lo-kit` 0.1.3). **Verificado:** 280 pruebas, `artifactory` 0, fit C88 sin cambios por la marca. **Pendiente (no comprobado):** Firefox, celular real; publicar `lo-figures` y `lo-kit` 0.1.3.
- **«Lee los compases» se dicta de oído (O47, reemplaza a O46; `lo-read-bars` 0.3.0 y `audio` 0.3.0; en producción desde 2026-12-16 (PR #35)):**
  «Dicta el compás» (golpe, sigue o silencio por casilla, con clic y por etapas), casilla que suena con distinta cantidad de golpes y lectura de la
  grilla con sonido. `audio` suma `sustain` (la nota se sostiene y se corta). **Verificado:** 266 pruebas, partidas en Chromium y WebKit, C88.
  **Pendiente (no comprobado):** oído en un celular real (que silencio y arco se distingan), Firefox.
- **«Disminuidos y aumentados» en tu instrumento (O45; `lo-dim-aug` 0.2.0; en producción desde 2026-12-16 (PR #35)):** diez preguntas por
  etapas (disminuido contra menor, aumentado contra mayor, los cuatro): mover la 5ª tocando, nombrar la forma y oír cuál suena; guitarra
  (tríada móvil de tres cuerdas), teclado y bajo. **Verificado:** 261 pruebas, partidas en Chromium y WebKit en los tres instrumentos,
  C88 en tres tamaños. **Pendiente (no comprobado):** oído, celular real y Firefox.
- **«Acordes de quinta» en tu instrumento (O44; `lo-power-chords` 0.2.0; en producción desde 2026-12-16 (PR #35)):** diez preguntas
  con las doce raíces: «Arma el acorde» (raíz y 5ª en el mástil, las teclas o el bajo), «¿Es X, Xm o X5?» y «¿Tiene 3ª?» de oído.
  **Verificado:** 255 pruebas, partidas en Chromium y WebKit en los tres instrumentos, C88 en tres tamaños. **Pendiente (no
  comprobado):** oído, celular real y Firefox.
- **«Manos de acorde» en tu instrumento y con cejilla (O43; `lo-chord-shapes` 0.2.0, `chord-core` 0.1.1; en producción desde 2026-12-16 (PR #35)):**
  diez preguntas en tres tipos (armar el acorde tocando cada cuerda en su traste, qué acorde es un diagrama y qué nota suena en un
  lugar marcado) y por etapas (G, C, D, Em y Am; después A, E y Dm; al final F y Bm con cejilla), sin séptimas. El mástil dibuja
  la cejilla (`barres` en `instruments`). **Verificado:** 246 pruebas y el build; partidas completas en el playground y en Aprende,
  en Chromium a 390 y 1.280 px y en WebKit con perfil de iPhone 14, en los tres instrumentos (armar bien, otro orden, cuerda con ×,
  otro traste, otra octava en el bajo, la cejilla al revelar F y Bm); cada pregunta cabe en 360 × 560, 390 × 664 y 1.366 × 768
  (0 de 180 estados sin caber; el lugar más chico que se toca baja a 20 px en 360 × 560, como en la lección 6). **Pendiente (no
  comprobado):** oído, celular real y Firefox.
- **«Luz y sombra» con el oído y tu instrumento (O42; `lo-major-minor-ear` 0.2.0; en producción desde 2026-12-16 (PR #35)):**
  diez preguntas en guitarra, bajo o teclado, en tres tipos mezclados (¿mayor o menor?, con el acorde en tu instrumento y el
  opuesto para comparar al responder; el acorde marcado de una progresión sintética, con la casilla que suena iluminada; tocar la
  3ª que se oyó desde la raíz marcada) y por etapas: los abiertos que más usan los temas, después en otra posición (cejilla,
  inversión o la 3ª arriba en el bajo) y al final también los que piden cejilla. **Verificado:** 233 pruebas y el build; en
  Aprende (vista previa local), partidas completas con dos semillas en Chromium a 390 y 1.280 px y en WebKit con perfil de
  iPhone 14, en los tres instrumentos, con los tres tipos de pregunta, aciertos y errores (la otra 3ª, otra nota, tocar la raíz),
  las etapas, la casilla que se ilumina y la 3ª destacada al responder, sin desplazamiento lateral ni errores de página. Medición
  de C88: caben 10 de 10 en 390 × 664 (Chromium y WebKit), en 360 × 560 y en 1366 × 768, en los tres instrumentos (lugar más chico
  para tocar: 20 px, teclado en 360 × 560). Las lecciones 1 a 5 sin fallas. Revisado en local por el usuario («todo bien este
  juego»). **Pendiente (no comprobado):** oído y celular real; publicar con el resto de Básico (C87).

- **«Escalera del acorde» en tu instrumento (O41; `lo-arpeggios` 0.2.0 e `instruments` 0.1.1; en producción desde 2026-12-16 (PR #35)):** diez preguntas en guitarra, bajo o teclado, en tres tipos mezclados (armar el arpegio tocando la 1ª, la 3ª, la 5ª
  y la 8ª en orden; tocar la 3ª, la 5ª o la 8ª de una raíz marcada; decir qué paso es una nota marcada) y con los acordes que más
  usan los temas, por etapas. La figura de las diapositivas acota sus marcas a lugares exactos (`places`). **Verificado:** 217
  pruebas y el build; en Aprende (vista previa local), partidas completas con tres semillas en Chromium a 390 y 1.280 px y en
  WebKit con perfil de iPhone 14, en los tres instrumentos, con los tres tipos de pregunta: las etapas, la escalera, aciertos y
  errores, los avisos que no cuentan como error (raíz muy aguda, la nota en otra octava), las marcas al responder, sin
  desplazamiento lateral ni errores de página. Medición de C88: en un celular de 390 × 664 caben 10 de 10 en los tres
  instrumentos (Chromium y WebKit), y también en 1366 × 768; en uno chico de 360 × 560 no caben 2 de 10 en guitarra y en teclado
  y 6 de 10 en bajo (hasta 36 px), con «Siguiente» siempre a la vista. Los recorridos de las lecciones 1 a 4 (diapositivas y
  juegos) sin fallas. **Pendiente (no comprobado):** revisión del usuario, oído y celular real; publicar con el resto de Básico
  (C87).

- **Cada pregunta cabe en la pantalla (O40; `lo-kit` 0.1.2, `instruments` 0.1.1 y `lo-arpeggios` 0.1.1; en producción desde 2026-12-16 (PR #35)):** modo ajustado con `data-lo-fit` (cuatro filas: marcador, tarjeta, figura con alternativas y
  la barra), figuras que se achican hasta lugares de 24 px, un paso «apretado» si aun así no cabe, barra fija abajo con el
  comentario, los botones para oír, «Reproduciendo…» y «Siguiente», y una ✕ que avisa con `lo:exit`. El mástil vertical de
  guitarra pasa a trastes cuadrados (633 de alto en vez de 760). **Verificado:** 208 pruebas y el build; en Aprende (vista previa
  local), los 20 juegos con 10 preguntas cada uno, antes y después de responder: en un celular de 390 × 664 caben 199 de 200 en
  Chromium (la otra se pasa por 2 px) y 200 de 200 en WebKit; en teclado 100 de 100 y en bajo 99 de 100 (2 px); en 1366 × 768 y
  1440 × 900, 200 de 200; el resultado cabe en todos. En un celular chico de 360 × 560 caben 187 de 200 en guitarra y unas 88 de
  100 en teclado: se desplaza el mástil de 12 trastes (la excepción decidida) y, al responder, algunas explicaciones largas
  («Lee los compases», «Escalera del acorde», «Luz y sombra») y «Manos de acorde» en teclado; en todas «Siguiente» queda a la
  vista. Además: «Reproduciendo…» nunca tapa «Siguiente», «Jugar» queda a la vista en la portada, la ✕ vuelve a la lección
  (portada y pregunta), el playground sin modo ajustado igual que antes y los recorridos de las lecciones 1 a 4 sin fallas
  (Chromium y WebKit). **Pendiente (no comprobado):** celular real (Safari y Chrome, con su barra que aparece y desaparece),
  girar el teléfono con una pregunta abierta, y la revisión del usuario.

- **«Eco en el mástil» por todo el mástil (O39; `lo-fretboard-notes` 0.2.0, `lo-kit` 0.1.2 e `instruments` 0.1.1; en producción desde 2026-12-16 (PR #35)):** diez preguntas en tres etapas (hasta el traste 5, hasta el 12 y con sostenidos y bemoles; en
  el teclado, una octava, dos y las negras) y tres tipos mezclados: tocar una nota en la cuerda pedida, decir qué nota es un traste
  marcado y tocar el eco de una nota marcada sin nombre. **Verificado:** 195 pruebas y el build; partidas completas en el
  playground y en Aprende (Chromium a 390 y 1.280 px y WebKit con perfil de iPhone 14, en los tres instrumentos: las etapas, la
  cuerda o la octava destacada, aciertos y errores, la misma nota en otra cuerda, la marcada del eco que solo suena, sin
  desplazamiento lateral ni errores de página); «Do es C» con el mismo dibujo (60 de 60 rondas) y los juegos de las lecciones 2 y
  3 sin cambios. **Pendiente:** revisión del usuario, oído, celular real; publicar con el resto de Básico (C87).

- **«Ladrillos de la armonía» y «Enarmonía» (O38; `lo-intervals` 0.2.0, `lo-enharmonic-spelling` 0.2.0, `instruments` 0.1.1 y
  `lo-kit` 0.1.2; en producción desde 2026-12-16 (PR #35)):** tocar medio tono o un tono desde una nota marcada, contar medios
  tonos y reconocer intervalos de oído; tocar una nota escrita con sostenido o con bemol y decir su otro nombre. «Toca la nota»
  compartido en `instruments`. **Verificado:** 195 pruebas y el build; partidas completas de los dos juegos en el playground
  (Chromium a 390 y 1.280 px y WebKit con perfil de iPhone 14, en los tres instrumentos: aciertos, errores, la nota en otra
  octava, los pasos numerados, sin desplazamiento lateral ni errores de página); «Do es C» con el mismo dibujo que antes (60 de 60
  rondas). **Pendiente:** revisión del usuario, oído, celular real; publicar con el resto de Básico (C87).

- **«Do es C» se juega en tu instrumento (O37; `lo-american-notation` 0.1.1, `lo-kit` 0.1.2 e `instruments` 0.1.1; en producción desde 2026-12-16 (PR #35)):** «Encuentra la nota» en la guitarra, el bajo o el teclado, y las preguntas de letra con la nota
  marcada en el instrumento; el cuestionario acepta una figura que se toca; de paso, la «C» de «¿Cómo…?», «A se dice La» y la
  marca de error del teclado. **Verificado:** 185 pruebas (las nuevas del kit fallan con el código anterior); partidas completas
  en el playground y en Aprende (Chromium a 390 y 1.280 px y WebKit con perfil de iPhone 14, en los tres instrumentos: aciertos,
  errores, respuesta con Enter, sin desplazamiento lateral ni errores de página); los otros juegos de alternativas, las figuras de
  la lección piloto y «Eco en el mástil» con el mismo dibujo que antes. **Pendiente:** revisión del usuario, oído, celular real;
  publicar con el resto de Básico (C87).

- **La «A» de una tabla es nota (O36, `lo-kit` 0.1.1; en producción desde 2026-12-16 (PR #35)):** la regla que separa la nota
  de la preposición ya no se equivoca con una celda «A», listas con espacios ni «A, en movimiento»; y una dependencia interna
  basta con que su rango incluya la versión actual. **Verificado:** 182 pruebas (la de la «A» falla con el código anterior) y la
  regla nueva medida en las 709 frases de las lecciones de Aprende (10 cambios, todos arreglos). **Pendiente:** la rama acumula los
  arreglos de los 10 juegos de Básico antes de un solo PR (C87); publicar.

- **El instrumento dibujado y tocable (O35, `instruments` 0.1.0 y `lo-fretboard-notes` 0.1.2; en rama `feat/instruments`):** el
  mástil de «Eco en el mástil» pasa a un paquete propio con tramo de trastes y la figura de una diapositiva para explorar las notas
  o pedir una («Escúchala» en Aprende). **Verificado:** 181 pruebas (13 nuevas); el SVG y las capturas de «Eco en el mástil» idénticos a los de
  antes en guitarra y bajo a 1.280 y 390 px, en el playground y en Aprende; con Aprende en local, la lección piloto en Chromium a 390
  y 1.280 px y en WebKit con perfil de iPhone 14, en los tres instrumentos. **Pendiente:** publicar y pasar `instruments` a
  público a mano (nace privado); oído y celular real. La rama no se sube hasta sumar los arreglos de los 10 juegos de Básico
  (C87, para ahorrar minutos de CI).

- **Lo pedido junto suena junto y las muestras se bajan antes (O34, `audio` 0.2.0; en producción desde 2026-12-15, PR #33):** un acorde,
  un arpegio o la guitarra y el bajo parten desde una sola hora aunque sus muestras lleguen desordenadas; `prefetch()` baja sin
  tocar el audio. **Verificado:** 168 pruebas (10 nuevas, que fallan con el sampler anterior) y, con Aprende en local, Chromium
  (red lenta y sin caché) y WebKit con perfil de iPhone 14; el pipeline de `main` publicó `audio` 0.2.0 y `lo-fretboard-notes` 0.1.1 y Aprende los
  usa desde el site PR #223 (S169). **Pendiente (no comprobado):** oído, iPhone real.

- **Ligado solo con su arco (O33, `lo-read-bars` 0.1.1):** como el sitio desde RD83. **Verificado:** pruebas. **Pendiente (no
  comprobado):** celular real; que el sitio suba al paquete nuevo.

- **Revisión de visibilidad (O32; en rama `feat/revisar-visibilidad`):** tras publicar, el pipeline falla con el enlace directo si un paquete
  nuevo sigue privado. **Verificado:** 157 pruebas y el script contra los 26 reales (todos públicos). **Pendiente (no comprobado):** que el
  `GITHUB_TOKEN` del workflow pueda leer la visibilidad (si no, solo avisa); se ve en el primer run de `main`.

- **Librería pública y Aprende fuera (O32; en producción desde 2026-12-11, PR #28):** `apps/aprende` y el despliegue en Hosting salen
  de este repo; los 26 paquetes pasan a `0.1.0` y el pipeline los publica en GitHub Packages (solo desde `main`). Aprende se
  reconstruye en el repo del site (PR aparte). **Verificado:** 154 pruebas y CI en verde; el pipeline de `main` publicó los 26
  paquetes `0.1.0`, que se pasaron a públicos a mano (la API no lo permite) y que el CI del site instala con su `GITHUB_TOKEN`; variables de
  Actions de GCP borradas. **Pendiente (no comprobado):** `npm install` local con token de cada dev.

- **Aprende como escuela y el instrumento en los juegos (O29, O30, O31; en producción desde 2026-12-10, PR #26):** una sola
  portada: primero el instrumento (Guitarra, Teclado, Bajo), después sus rutas Básico e Intermedio y cómo profundizar con sus
  guías (el bajo, sin guía publicado, no muestra clases); fichas (saxo) y Guías, todo sin cuenta; las rutas y lecciones siguen
  pidiendo cuenta y sin la marca de sesión no se carga Firebase. El instrumento se guarda en el dispositivo y el avance es uno
  solo. Los tres juegos de guitarra tienen versión de teclado y de bajo («Eco en el teclado», «El acorde en movimiento»,
  «Patrones en movimiento», …) con sus portadas; las lecciones cambian sus textos y diagramas por instrumento; suena piano en
  teclado y bajo eléctrico en bajo, y cada persona baja solo sus muestras. El playground tiene el selector y `?instrumento=`.
  **Sin juegos libres (O31):** solo se juega en Aprende, con cuenta; la portada ya no enlaza al playground (una prueba lo
  impide) y el pipeline ya no lo publica en GitHub Pages; queda para desarrollo local.
  **Verificado en local:** 220 pruebas (con controles negativos de las nuevas); Chromium a 390 y 1.280 px con los tres
  instrumentos en Aprende (elegir, recordar al recargar, rutas, las tres lecciones con sus 6 diapositivas y «Oír», y una
  partida entera de cada juego) y en el playground (selector, `?instrumento=`, los tres juegos y «Pulso» con guitarra aunque
  se elija teclado): sin errores de consola, sin desplazamiento lateral, sin Firebase sin sesión, y solo las carpetas de
  muestras del instrumento; la escuela con y sin sesión y con y sin guías de prueba; las dos aplicaciones compilan con las
  muestras de piano y bajo. **Corregido en el camino:** los botones «Oír» quedaban bloqueados en bajo si un juego se abría con
  algo sonando, y en celular el teclado de «Eco en el teclado» y las opciones de teclado de «Manos de acorde» eran muy chicos.
  **En producción:** CI y pipeline de `main` en verde; con `curl` en `acordia.io` y `web.app`, el paquete nuevo (selector,
  «El acorde en movimiento», «Patrones en movimiento», sin juegos libres) y las muestras de piano y bajo como audio; con
  navegador sin sesión a 390 y 1.280 px, la portada con el selector, sin desplazamiento lateral, sin Firebase (solo Google
  Fonts, como antes) y la ruta salta a entrar; el único 404 es `/guides.json`, esperado hasta el paso 3.
  **Pendiente:** despublicar GitHub Pages, oído y celular real, la ruta con una cuenta real, `/guides.json` en el sitio (paso 3 del carril); el paquete
  compilado en local no tiene la llave de Firebase, así que el salto a entrar se comprobó en la vista previa con `?sesion=no`.
- **Vigilar el reloj y recuperar el audio (O28; 2026-12-03, en PR):** con O27 el usuario mejoró, pero el registro siguiente mostró un contexto «running»
  cuyo reloj no avanza tras `interrupted` → `suspended` (`resume()` resuelve bien), un contexto nuevo también mudo y un `<audio>` que sí suena. Ahora, tras
  reanudar, se comprueba el reloj a los 400 ms y, si no corre, se prueba (1) reactivar la sesión con `<audio>` silencioso y `resume()`, (2) `suspend()` +
  `resume()`, y si nada sirve Aprende avisa «El sonido se detuvo. Cierra esta pestaña y ábrela de nuevo.». Verificado: 160 pruebas y Aprende compila.
  **Pendiente (no comprobado):** que algún paso recupere el sonido en un iPhone real (el registro dice cuál); el aviso a ojo.
- **`resume()` en cada gesto (O27; 2026-12-03, en PR):** el panel de O26 reprodujo el fallo en iPhone al salir a WhatsApp y volver: el contexto
  sigue en `running` sin ningún cambio de estado y el sonido no vuelve; nuestro código no lo reintentaba porque solo llamaba a `resume()` si
  el estado no era `running`. El reproductor de render (que no falla) llama a `resume()` en cada ▶. Paso 1: `resumeAudio()` llama a `resume()`
  siempre; el diagnóstico suma el estado de la sesión de audio y si el reloj del contexto avanza. Verificado: 153 pruebas y el panel en
  Chromium. **Pendiente (no comprobado):** que el sonido vuelva en un iPhone real; si no, paso 2 (`suspend()` + `resume()` o recrear el contexto).
- **Diagnóstico de audio en Aprende (O26; 2026-12-02, en PR):** una persona en iPhone bloqueó el celular jugando, el sonido no volvió y recargar
  no lo arregló (mismo patrón que el pendiente 20 del control). Con `?debug=audio` Aprende muestra un panel plegable (estado del contexto, tres
  pitidos: página, contexto nuevo y `<audio>`, «Se oyó» / «No se oyó» y «Copiar registro») y guarda un registro de los últimos 200 eventos del audio
  en `sessionStorage`. Sin el parámetro no cambia nada. **No arregla el sonido.** Verificado: 148 pruebas en verde (nuevas: tope de 200, recarga,
  lista cerrada de claves, `resume()` sin respuesta y rechazado, y que sin parámetro no se instala nada), compilación de Aprende y el panel en
  Chromium con un arnés local (pitidos, recarga, copiar registro). **Pendiente:** el panel en un iPhone real (bloqueo de pantalla, «Copiar registro»
  en Safari); que alguien reproduzca el fallo con el panel abierto y comparta el registro para decidir la solución; verificar con `curl` tras el
  despliegue que el paquete servido lo trae.
- Repo creado y publicado en GitHub Pages (https://saul-music.github.io/saul-music-learning-objects/).
- Cinco OA en un recorrido (O6), sobre el kit común (O5): «Do es C», «El misterio de E#», «Eco en el mástil»,
  «Escalera del acorde» y «Luz y sombra», cada uno con portada y README.
- Tercer juego en dos OA (O8): «Manos de acorde» y «Pulso». Siete juegos en el recorrido.
- Ocho juegos: «Nombra bien la nota» (O12) es el paso 3, entre «El misterio de E#» y «Eco en el mástil».
- Un solo sonido a la vez y cuenta regresiva sin recorte (O11).
- Look de juego (O9): pantallas de título, cuenta regresiva, marcador con puntos y combo, resultados con estrellas
  y récord, mapa de niveles, tipografía musical (Petaluma, Noto Music), colores de ganar/perder y efectos de sonido.
- Aprende: ruta Básico de diez lecciones (sin «Pulso»; con «Acordes de quinta», «Disminuidos y aumentados» y «Lee los compases», que reemplaza a «Lee la partitura»: O23), camino visual y bono de rapidez con el doble de tiempo (O22). 110 pruebas.

## Pendientes

- Probar en iPhone y Android reales, y oírlo (también los efectos de sonido y el volumen frente a la guitarra).
- El playground muestra los prerrequisitos pero no bloquea el orden: decidir si se guarda el avance y se bloquea.

## Bitácora

```text
2026-11-20 · creación · prototipo del playground y primer OA; pipeline tests -> build -> deploy · O1 a O4
2026-11-20 · segundo juego · kit común y cuatro OA nuevos con portada y README; recorrido en la galería · O5, O6
2026-11-20 · licencia · CC BY 4.0 con crédito a Acordia (SAÚL música) para código y contenido · O7
2026-11-20 · tercer juego · «Manos de acorde» (chords-db) y «Pulso» (regla de rasgueo); LICENSE oficial y NOTICE.md · O8
2026-11-20 · look de juego · núcleo visual nuevo en lo-kit con la misma lógica; mapa de niveles; puntuación, récords y estrellas; tipografía musical y colores de ganar/perder · O9
2026-11-20 · audio en iPhone · sesión «playback» (interruptor de silencio), un solo contexto, reanudar en cada toque y ?debug=audio · O10
```
2026-11-20 · arreglos de juego y juego nuevo · cuenta regresiva sin recorte y un sonido a la vez con «Reproduciendo…» (PR #5, O11); «Nombra bien la nota», ortografía enarmónica (O12) · pendiente: ojo y oído en celular real
2026-11-20 · errores de la carpeta BUGS · alfabeto sin delatar la vecina, descripción y tarjetas de «Luz y sombra» (texto en línea, un sonido a la vez), `[object HTMLSpanElement]` en «Pulso», notas de acordes en tipografía musical en «Nombra bien la nota» (O13) · pendiente: celular real
2026-11-23 · puntaje templado (O14) · hasta 10 por acierto y 100 por partida, la racha no multiplica, récords del navegador en clave nueva y evento `lo:result` para alojar los juegos en Aprende; 63 pruebas y build en verde · pendiente: verlo a ojo en celular real · O14, C44
2026-11-23 · Aprende, path básico (O15, en PR) · `apps/aprende/`: inicio, mapa de lecciones, diapositivas con figuras y sonido y el juego de cada lección; 8 lecciones del path básico; solo con cuenta, avance por `/api/me/progress`; despliegue a Hosting bajo `/aprende/` (script que conserva la configuración vigente, WIF, solo main); derechos reservados en esa carpeta; 92 pruebas y una corrida de navegador completa · pendiente: primer despliegue real, cuentas reales, celular real · O15, C44
2026-11-23 · Aprende en producción (O17) · publicado en `https://saulapp-music.web.app/aprende/` tras tres intentos (URLs reservadas, `run.viewer`, y una comprobación que no esperaba al CDN); verificado con `curl` y con un navegador real y el SDK real: sin sesión pide entrar · pendiente: probarlo con una cuenta real (entrar, aceptar v3, jugar, guardar), celular real, iPhone · O17, O16, O15, C44
2026-11-24 · Aprende y Mi cuenta (O19, en PR) · publica `/aprende/lessons.json` (solo id y título), anota «continuar» al abrir una lección, deja la marca de sesión y enlaza a `/mi-acordia.html`; 96 pruebas y corrida de navegador · pendiente: cuenta real · O19, C45
2026-11-24 · solo «Básico» (O20, en PR) · se quitan de la portada de Aprende las tarjetas «Pronto» de Intermedio y Avanzado; `COMING` vacío y fijado por una prueba · O20
2026-11-24 · seis diapositivas y pregunta centrada (O21, en PR) · las 8 lecciones de Aprende pasan a 6 diapositivas (13 nuevas) y `lo-kit` centra cada pregunta en pantallas de hasta 700 px; 101 pruebas · pendiente: revisar el texto nuevo y verlo en celular real (iPhone) · O21
2026-11-24 · path básico a diez lecciones (O22, en PR) · sin Pulso en Aprende, tres juegos nuevos, camino visual y tiempo doble; 110 pruebas y recorrido en Chromium sin errores · pendiente: revisar el texto, celular real y oído · O22
2026-11-24 · «Lee los compases» (O23, en PR) · se archiva `lo-read-chart` (escribir partituras es de admin; queda para un onboarding privado) y entra `lo-read-bars`, que enseña a leer la grilla (reparto de tiempos, orden, arco, gris, silencio, × 2, clave de tiempo y un cuarto de oído); misma posición en Aprende, 115 pruebas y recorrido en Chromium sin errores · pendiente: texto de la lección, oído del juego y celular real, por el usuario · O23
2026-11-24 · ruta Intermedio (O24, en PR) · diez lecciones de 6 diapositivas con diagramas de guitarra y diez juegos (`lo-barre-chords` … `lo-study-song`) sobre `chord-core`; identidad visual por ruta (oro y jade) y fondo animado del hilo; 137 pruebas y recorrido de los diez juegos en Chromium sin errores · pendiente: el usuario revisa el plan de estudio de punta a punta (≈ 2 semanas) · O24
2026-11-25 · Aprende sin sesión salta directo a entrar (O25, en PR) · antes mostraba una pantalla con un botón: dos pasos; ahora va a `/entrar.html?volver=/aprende/…` y vuelve a la misma lección · pendiente: mezclar y verificar en producción
2026-12-02 · diagnóstico de audio en Aprende · plan aprobado; `packages/audio` suma registro y panel, activos solo con `?debug=audio`; sin arreglo del sonido · pendiente: iPhone real, primer registro de un fallo · O26
2026-12-03 · resume() en cada gesto · registros de O26 muestran contexto «running» sin cambios de estado y sin sonido; comparado con el reproductor de render, que llama a resume() en cada ▶ · pendiente: prueba en iPhone real, paso 2 si no basta · O27
2026-12-03 · vigilar el reloj y recuperar el audio · registro con reloj congelado tras interrupted→suspended, contexto nuevo mudo y <audio> sonando; plan aprobado, juegos en PR · pendiente: prueba en iPhone real · O28
2026-12-09 · Aprende como escuela · plan aprobado (paso 1 del carril de la escuela, C77): portada de cursos, cursos, fichas y Guías públicos, rutas con cuenta, Firebase solo con la marca de sesión, lecciones de guitarra marcadas · pendiente: revisión del usuario, PR, `/guides.json` del sitio · O29
2026-12-10 · instrumento en los juegos · a pedido del usuario, ocho decisiones de a una (una portada, los tres instrumentos desde ya, «El acorde en movimiento», sonido por instrumento, guardado en el dispositivo, un avance, sin clases de bajo sin guía, selector en el playground) y plan aprobado; O29 reescrita y O30; tres juegos en tres versiones, lecciones por instrumento, piano y bajo eléctrico; verificado en local con navegador · pendiente: revisión del usuario, PR · O29, O30
2026-12-10 · sin juegos libres · pedido del usuario: solo se juega en Aprende con cuenta; elegido retirar el playground público: sin la tarjeta «¿Solo quieres jugar?», sin el job de GitHub Pages y una prueba que impide volver a enlazarlo; 220 pruebas · pendiente: despublicar Pages tras mezclar · O31 (control C80)
2026-12-10 · escuela con instrumento en producción · PR #26 mezclado con CI en verde y publicado por el pipeline; verificado con `curl` y navegador en `acordia.io` y `web.app` · pendiente: despublicar GitHub Pages, oído, celular y cuenta reales · O29 a O31
2026-12-23 · prueba de curso (O58, C101) · `mountCourseTest` en `lo-kit` 0.1.6; reemplaza la prueba por lección y devuelve el sonido a las preguntas de oído · pendiente: mezclar el PR, celular real y oído
