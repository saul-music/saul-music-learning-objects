# Decisiones de saul-music-learning-objects

Las decisiones no se borran: se reemplazan. Prefijo **O**. Las globales viven en el control (C16).

## O1 · Stack del monorepo (2026-11-20)

npm workspaces, Vite (playground), `tonal` (teoría), Web Audio con las muestras de guitarra de Acordia,
DOM + SVG para los juegos (sin motor de juegos) y Vitest. Todo MIT salvo las muestras (CC BY 3.0). Descartados:
`webaudiofont` (GPL), Phaser y Kaplay (sobran para cuestionarios), Tone.js (no hace falta). Postergados: VexFlow
(partitura) y Web MIDI (Safari no lo soporta).

## O2 · Un OA por objetivo, con metadatos LOM (2026-11-20)

Cada OA declara sus metadatos (subconjunto de IEEE LOM) y sus componentes internos (objetivo, contenido,
actividad, evaluación). Los prerrequisitos van en `relation` con `kind: "requires"`; el playground los muestra.

## O3 · Clave americana siempre (2026-11-20)

Las notas se muestran en clave americana; la latina solo como apoyo hablado. Sin selector de notación.

## O4 · Sostenidos siempre en el mástil (2026-11-20)

«La misma nota en otra cuerda» usa las 12 notas y exige haber pasado el OA de intervalos y alteraciones.

## O5 · Kit común `lo-kit` (2026-11-20)

Lo que comparten los OA (introducción, cuestionario de alternativas, avance, efectos de acierto y error, resumen,
teclado de piano y nombres de notas) vive en `packages/lo-kit`. Cada OA aporta su lógica, su figura y sus
metadatos; así un OA nuevo no repite la interfaz y todos se ven y se comportan igual.

## O6 · Recorrido y nombres de los juegos (2026-11-20)

Cinco OA en orden, encadenados por sus prerrequisitos: 1 «Do es C» (clave americana), 2 «El misterio de E#»
(intervalos, alteraciones y notas raras), 3 «Eco en el mástil» (la misma nota en otra cuerda), 4 «Escalera del
acorde» (arpegio 1ª–3ª–5ª–8ª) y 5 «Luz y sombra» (mayor o menor de oído). El segundo juego pedido se dividió en
cuatro OA por granularidad (un objetivo por OA). El tercer juego (a partir de `saul-music-site-midi`) queda para el
segundo incremento.

## O7 · Licencia CC BY 4.0 (2026-11-20)

Todo el repo (código, juegos, textos, portadas y metadatos) se publica bajo CC BY 4.0, © Acordia (SAÚL música):
cualquiera puede usarlo y adaptarlo, con cualquier fin, **siempre que dé crédito**. Lo pidió el usuario («de CC,
pero que siempre tengan que darme créditos»). Nota: Creative Commons no recomienda sus licencias para software
(no tratan patentes ni distribución de código fuente); se acepta porque aquí pesa más el contenido educativo y el
crédito. Quedan fuera las muestras (CC BY 3.0), las dependencias (MIT) y las fuentes (OFL).

## O8 · Tercer juego en dos OA: «Manos de acorde» y «Pulso» (2026-11-20)

Lo que había en `saul-music-site-midi` (formas de acordes de chords-db, la regla de rasgueo del laboratorio y la
guitarra) se convierte en dos OA, a pedido del usuario: 6 «Manos de acorde» (formas de acordes mayores, menores y de
séptima, y qué nota suena en cada cuerda; subconjunto de chords-db, MIT) y 7 «Pulso» (redonda, blancas, negras y
blanca con punto, la regla «1 acorde → un golpe, 2 → blancas, más → negras» y contar tiempos, con metrónomo). El kit
admite alternativas con figura (diagramas) y el sampler suma un clic de metrónomo sintetizado. `LICENSE` queda con el
texto oficial de CC BY 4.0 (para que GitHub la reconozca) y el aviso de crédito pasa a `NOTICE.md`.

## O9 · Look de juego, con la misma funcionalidad (2026-11-20)

Pedido del usuario: que los OA se sientan como juegos y no como encuestas animadas, sin cambiar lo que enseñan.
Se cambia el núcleo visual (`lo-kit`), no la lógica de los OA (sus `theory.js` y pruebas quedan iguales):

- **Pantallas de juego:** título (portada, récord, estrellas y botón «Jugar»), cuenta regresiva «3, 2, 1, ¡Ya!»,
  marcador (ronda, pista de 10 casillas gana/pierde, puntos que cuentan, combo y sonido), resultados (1 a 3
  estrellas, puntos, récord, racha máxima, precisión, repaso y «Siguiente juego»). La galería pasa a ser un
  **mapa de niveles** con el progreso y el siguiente nivel recomendado.
- **Puntuación:** 100 por acierto + bono por rapidez (hasta 100, baja en 12 s; el tiempo **no** corta la pregunta)
  × combo (×2 desde 3 aciertos seguidos, ×3 desde 5, ×4 desde 8). Estrellas solo por aciertos (3 con 9–10, 2 con
  7–8, 1 con 4–6). Récord y estrellas en `localStorage` del navegador (sin datos personales ni servidor).
- **Tipografía musical:** notas y cifrados en Petaluma Script (la de acordes de Acordia, OFL) con ♯ y ♭ reales;
  figuras y claves en Noto Music (OFL, Google Fonts). El texto corrido reconoce notas alteradas, cifrados y notas
  en listas.
- **Colores de ganar y perder:** extensión del tema (`--ac-win` jade y `--ac-lose` terracota, en Noche y Marfil);
  la marca no cambia. Estilo plano: el volumen de botones y fichas es un canto inferior sólido, sin sombras difusas.
- **Efectos de sonido** sintetizados con Web Audio (sin archivos), aparte de la música, con silencio recordado.
- **Atajos:** teclas 1 a 4 para responder y Enter para seguir. Todo respeta `prefers-reduced-motion`.

## O10 · Audio preparado para iPhone (2026-11-20)

En iPhone no sonaba nada. Causa más probable: iOS calla Web Audio con el interruptor de silencio del costado, y el
playground no declaraba la sesión de audio como reproducción (el reproductor de Acordia sí lo hace). Se corrige en
`packages/audio/src/context.js`:

- `navigator.audioSession.type = "playback"` antes de crear el contexto y en cada gesto (Safari 16.4+); en iOS más
  antiguo, un `<audio>` silencioso en el primer toque cumple el mismo papel.
- **Un solo contexto** para guitarra y efectos (antes había dos).
- **Reanudar en cada toque**: iOS suspende o «interrumpe» el contexto al cambiar de app y solo un gesto lo reanuda.
- Respaldo `webkitAudioContext` y `decodeAudioData` con callbacks para Safari antiguo; cada muestra se baja una vez.
- Diagnóstico: `?debug=audio` en la dirección muestra el estado del contexto y la sesión, con botones de prueba.

## O11 · Un sonido a la vez y cuenta regresiva sin recorte (2026-11-20)

- La cuenta regresiva recortaba el «¡Ya!»: el escenario estaba vacío y la capa absoluta medía ~65 px. Ahora el escenario toma altura mínima mientras cuenta.
- El sampler expone `isSounding()` y `onSounding()`. Mientras algo suena, los botones `lo-listen` («Oír…») quedan bloqueados y aparece el cartel animado «Reproduciendo…» (`bindSound` en `lo-kit`, desde `createShell`).

## O12 · «Nombra bien la nota» (2026-11-20)

Nuevo OA `lo-enharmonic-spelling`, paso 3 del recorrido (requiere «El misterio de E#»; «Eco en el mástil» pasa a requerirlo).
Enseña ortografía enarmónica práctica: cada letra una vez, sostenido o bemol según la tonalidad (con el criterio «si dudas, bemol»,
sin regla dura) y por qué casi nunca se ven E#, B#, Fb y Cb. Cuatro tipos de pregunta; tonalidades mayores hasta 3 alteraciones más F# y Gb
(y C#/Cb solo como respuesta de las notas raras). Sin menores por ahora. Decisiones mías, revisables: la dirección de la estrategia
(sostenido al subir en tonalidades de sostenidos, bemol al bajar en las de bemoles) y la portada.

## O13 · Cuatro errores de interfaz (2026-11-20)

- **Do es C (alfabeto):** el anillo de letras mostraba la vecina de la nota de partida, o sea la respuesta. Antes de responder solo se ve la letra de partida; el resto son casillas «?».
- **Luz y sombra y demás descripciones:** el `figcaption` era `flex` y partía el texto en cada nota; ahora es texto corrido. Las tarjetas que suenan de la demo (Luz y sombra y Manos de acorde) pasan a `lo-listen`: esperan a que termine el sonido (O11).
- **Pulso:** `el()` aplanaba un solo nivel de hijos y mostraba `[object HTMLSpanElement]`; ahora aplana todos.
- **Nombra bien la nota:** las alternativas de acorde dibujan cada nota en tipografía musical (la G suelta salía en texto chico).

## O14 · Puntaje templado y evento de resultado (2026-11-23)

**Decisión del usuario (C44, cierra C37 del control).** Los números eran demasiado grandes (hasta 800 por acierto y miles por partida).

- **Escala nueva:** un acierto vale **7 puntos más hasta 3 por rapidez** (10 como máximo); un error, 0. Con 10 rondas, una partida vale **hasta 100**. Las estrellas no cambian (3 con 9 o 10 aciertos, 2 con 7 u 8, 1 con 4 a 6).
- **La racha ya no multiplica los puntos:** se sigue celebrando (el marcador dice «racha», el banner «racha de N» desde 3 y el sonido sube de nivel), pero no cambia el puntaje. `comboMultiplier` queda solo como nivel de celebración.
- **`gamePoints(puntos, rondas)`** lleva cualquier número de rondas a la escala de 0 a 100 (con otras rondas, una partida también vale como máximo 100).
- **Récords del navegador en una clave nueva** (`acordia-lo:v2:<id>`): los récords viejos, en miles, no sirven de comparación y habrían impedido todo «nuevo récord». Se pierden los récords locales anteriores; eran de prueba.
- **Evento `lo:result`:** al mostrar los resultados, el kit lanza en la pantalla del juego un `CustomEvent` que burbujea, con `detail: { points (0 a 100), stars (0 a 3), correct, rounds }`. Así quien aloje un juego (las lecciones de Aprende) guarda el avance **sin tocar ningún OA**: ninguno cambió. Lo usan todos los juegos, porque pasan por `renderResults`.
- **Pruebas:** la escala (nunca más de 10 por respuesta, sea cual sea la racha), `gamePoints` con otras rondas, el récord con la clave nueva.
- **Sin comprobar:** el aspecto del marcador con «racha» en un celular real.

## O15 · Aprende: la app de lecciones (2026-11-23)

**Decisión del usuario (C44; control C20 a C25, C32).** Una app con rutas de lecciones cortas que terminan en un juego, en `apps/aprende/`.

- **Qué es:** inicio con las rutas (Básico, y «Pronto» Intermedio y Avanzado), mapa de lecciones de la ruta con estrellas y puntos, y la lección: **de 3 a 6 diapositivas** (texto, figuras de teclado o tablas y botones «Oír» con la guitarra) y, al final, **el juego** del OA correspondiente, montado tal cual. El juego lanza `lo:result` (O14) y la app guarda el avance.
- **Path básico:** ocho lecciones, una por juego, en el orden del recorrido: Do es C, El misterio de E#, Nombra bien la nota, Eco en el mástil, Escalera del acorde, Luz y sombra, Manos de acorde y Pulso. El orden se **recomienda** (insignia «Sigue aquí» en la primera sin jugar) pero **no se bloquea**.
- **Solo con cuenta (C23, C24):** la app lee la sesión de Firebase (mismo origen que `/entrar.html`, así que la comparte); sin sesión o sin el aviso vigente aceptado, manda a `/entrar.html?volver=/aprende/…`, que regresa al terminar. El progreso va a `GET` y `PUT /api/me/progress` del sitio (S103): nada de Firestore en el navegador.
- **Datos:** `{ ruta: { lección: { points 0 a 100, stars 0 a 3, plays } } }`. Los identificadores de lección tienen como máximo 24 caracteres (lo exige el servidor); una prueba lo comprueba (de ahí `misterio-de-e` y no `el-misterio-de-e-sostenido`).
- **Servicio:** archivos estáticos con `base: /aprende/` y rutas por `#/`, así que **no necesita reglas de reescritura**. `scripts/deploy-hosting.mjs` los publica en Firebase Hosting: toma la configuración de la versión vigente (el rewrite `** -> musicsite` y `noindex` los fija infra, `hosting.sh`), crea una versión nueva con esa configuración y solo los archivos de `/aprende/`, sube lo que falta, finaliza y lanza. **Se niega** si la versión vigente no tiene rewrites o trae archivos ajenos a `/aprende/` (se perderían). Pipeline: tests, build, Pages y por último «publicar Aprende» (sin Pages desde O31), solo en main, con Workload Identity Federation (cuenta `aprende-deployer`, infra I18) y la llave pública del navegador desde la variable `FIREBASE_SITE_API_KEY`.
- **Licencia (C22):** `apps/aprende/` es **todos los derechos reservados** (`apps/aprende/LICENSE`); el resto del repo sigue CC BY 4.0 y `NOTICE.md` y el README lo dicen. El código es público (el repo lo es), pero las lecciones no se pueden copiar ni redistribuir.
- **Contenido:** original de Acordia, sin letras ni canciones (M9); clave americana siempre; una prueba rechaza «Do#», «Reb» y similares.
- **Pruebas:** lógica de avance, cliente de API (token solo en la cabecera, errores con su estado), forma y consistencia de las lecciones (3 a 6 diapositivas, el juego existe y su título coincide, identificadores válidos, notas MIDI en rango, figuras y tablas bien formadas) y el despliegue contra una API de Hosting falsa (10 casos). Además se probó en un navegador real, con la API y el SDK de Firebase simulados: sin sesión, inicio, ruta, lección, juego completo con un único `PUT`, avance visible al volver, flechas del teclado y celular sin desborde.
- **Sin comprobar:** con cuentas reales en producción, el audio en un celular real (y en iPhone), el aspecto en Safari, y que `versions` y `populateFiles` se comporten en la API real como en la simulada (se verá en el primer despliegue).

## O16 · Las URLs reservadas de Firebase no cuentan como archivos ajenos (2026-11-23)

**Hallazgo del primer despliegue real de Aprende (O15).** El guardián de `deploy-hosting.mjs` se negó, sin publicar nada, porque la versión vigente traía 2 archivos que no eran de `/aprende/`: `/__/firebase/init.js` y similares. Son **URLs reservadas que Firebase Hosting agrega solo a cada versión** (de ahí salen `/__/auth/handler` y `/__/firebase/init.json`, de los que depende el login del sitio). No son archivos de nadie.

- **Arreglo:** el guardián ignora todo lo que empiece con `/__/`. Una prueba lo cubre.
- **Comprobación posterior (smoke):** el pipeline verifica que `/__/firebase/init.json` responda 200 y que `/__/auth/handler` traiga Firebase, además de `/privacidad.html` (que pasa por el rewrite a Cloud Run). Si una versión perdiera las URLs reservadas, el login se rompería y el pipeline lo diría.
- **Lección:** el guardián hizo su trabajo (falló cerrado antes de tocar nada) y la suposición «versión sin archivos propios = 0 archivos» era falsa. Se descubrió porque el pipeline corre contra el Hosting real; con la API falsa no se veía.

## O17 · Primer despliegue real de Aprende y su comprobación (2026-11-23)

**Aprende quedó publicado en `https://saulapp-music.web.app/aprende/`** tras tres intentos; cada uno enseñó algo y ninguno dañó el sitio (el guardián falló cerrado antes de tocar nada):

1. Se negó por las URLs reservadas de Firebase (`/__/…`): O16 e infra I20.
2. Hosting respondió 403 por falta de `run.services.get` sobre `musicsite`: infra I21 (`roles/run.viewer`).
3. Publicó (53 archivos, 736 KB comprimidos), pero **la comprobación posterior falló** porque corrió justo al lanzar la versión y el CDN aún no la servía. Ahora **reintenta hasta 2 minutos**.

- **Verificado en producción tras publicar:** `/aprende/` 200; el JS, el CSS y las muestras de guitarra con su tipo correcto; `/aprende` redirige a `/aprende/`; cabecera `noindex`; el sitio, una página de canción, `/privacidad.html`, `/entrar.html`, `/__/firebase/init.json` y `/__/auth/handler` siguen en 200; la API sin token da 404. Con un navegador real y el **SDK de Firebase real**: sin errores de consola, sin sesión pide entrar y el enlace lleva a `/entrar.html?volver=/aprende/`.
- **Sin comprobar:** con una cuenta real (entrar, aceptar el aviso v3, jugar y guardar el avance), el audio en un celular real y en iPhone, y Safari.

## O18 · Foco en la diapositiva (2026-11-23)

Accesibilidad de Aprende: al avanzar o retroceder, el foco pasa al **título de la diapositiva** (o al del juego), para que quien usa teclado o lector de pantalla sepa dónde está; al abrir una lección no se mueve el foco. El título lleva `tabindex="-1"` (recibe foco por programa, no entra en el orden del Tab) y sin contorno, porque no es un control. Comprobado en un navegador real. **Sin comprobar:** con un lector de pantalla real (VoiceOver, TalkBack).

## O19 · Catálogo público, «continuar» y enlace a «Mi cuenta» (2026-11-24)

**Tanda 1 de «Mi Acordia» (control C45, site S104).** Aprende se integra con la cuenta del sitio:

- **`/aprende/lessons.json`:** el build lo escribe después de Vite (`scripts/lessons-json.mjs`, a partir de `src/catalog.js`) con las rutas y las lecciones **solo con id y título**: nada del contenido, que tiene derechos reservados. «Mi cuenta» lo lee para mostrar títulos reales; sin él, muestra lo guardado.
- **«Continuar»:** al abrir una lección, Aprende anota `PUT /api/me/continue` con `{ lesson: { path, lesson } }`. Es de disparar y olvidar: si falla, no se le muestra nada a la persona.
- **Marca de sesión:** con sesión deja `localStorage["acordia-session"] = "1"` (sin datos personales) y sin sesión la quita; las páginas de tema del sitio solo cargarán Firebase si existe (tanda 2).
- **«Mi cuenta»** del encabezado va ahora a `/mi-acordia.html`.
- **Pruebas:** el catálogo (solo id y título, sin contenido), el script que escribe el archivo y el cliente (`saveContinue`); y una corrida de navegador: abrir una lección anota «continuar», con sesión queda la marca y sin sesión no, y el enlace apunta a la página nueva.

## O20 · Por ahora solo la ruta «Básico» (2026-11-24)

**Decisión del usuario.** Se quitan de la portada de Aprende las tarjetas «Pronto» de Intermedio y Avanzado (C32 las anunciaba): hoy solo existe **Básico** y no se anuncia nada que no exista. `COMING` queda vacío y una prueba lo fija; para anunciar una ruta futura se agrega ahí. Los destinos por nivel del botón «Aprende teoría» siguen yendo al path básico.


## O21 · Seis diapositivas por lección y pregunta centrada en el teléfono (2026-11-24)

- **Decisión (del usuario):** todas las lecciones de Aprende tienen exactamente 6 diapositivas antes del juego (antes, de 3 a 5), y en el teléfono cada pregunta del juego se centra en la pantalla.
- **Contenido:** 13 diapositivas nuevas, originales, en clave americana y sin datos de terceros. La prueba de `lessons.test.js` exige 6 (antes aceptaba de 3 a 6). Su exactitud teórica la revisa el usuario.
- **Centrado:** `centerOnPhone` en `lo-kit` (`scrollIntoView` al centro) tras renderizar cada pregunta nueva, solo con ancho ≤ 700 px y sin animación con `prefers-reduced-motion`. Va en el kit, así que lo heredan los ocho juegos. No se mueve la pantalla al responder, solo al aparecer la pregunta.

## O22 · Path básico a diez lecciones, camino visual y el doble de tiempo (2026-11-24)

**Decisión del usuario.** Se retira «Pulso» de Aprende (sigue en el playground), se agregan tres juegos y se rehace la ruta como camino.

- **Tres juegos nuevos (un OA cada uno, con portada, README y pruebas):** «Acordes de quinta» (`lo-power-chords`: X5 = raíz + 5ª, sin 3ª), «Disminuidos y aumentados» (`lo-dim-aug`: la 5ª baja o sube medio tono desde el menor o el mayor; solo raíces sin dobles alteraciones, así que `E aug` se escribe E – G♯ – B♯) y «Lee la partitura» (`lo-read-chart`, elegido por Claude). Orden: tras «Manos de acorde», en ese orden (el de quinta antes de alterar la 5ª).
- **Por qué «Lee la partitura»:** el objetivo es poder leer cualquier tema básico de la Biblioteca. Se midió en la publicación vigente (42 temas, solo la versión de partitura simple): los acordes son **solo mayores, menores y `X5`** (2.480 compases con mayor o menor, 12 con `X5` en un tema) y las marcas son `%` (502), `-` (partes del compás), `_` (157), `.` (29), `x2` y los nombres de sección; compases 4/4 (39), 3/4 (2) y 6/8 (1). Las notas, los acordes y el 5 ya estaban cubiertos; faltaba leer la línea. «Pulso» salió, así que la lección explica de qué dura cada parte del compás. Los datos no entran al repo (es público): los ejercicios son sintéticos. 6/8 queda fuera del juego.
- **Diez lecciones**, seis diapositivas cada una (O21). El avance guardado de «Pulso» no se borra: simplemente no cuenta en la ruta.
- **Tiempo doble:** la ventana del bono de rapidez pasa de 12 a 24 s y «rápido» de 3 a 6 s. Sigue sin perder la pregunta por tiempo (duda 1 de O9 resuelta: no hay modo contrarreloj). El récord guardado no cambia de escala.
- **Camino visual:** la ruta ya no es una lista de tarjetas: nodos con la portada del juego, tarjetas a izquierda y derecha, línea punteada, estado jugado (jade) y siguiente (oro, con «¡Sigue aquí!»), como el mapa de niveles del playground. No bloquea el orden. Los tres juegos nuevos también están en el playground, antes de «Pulso».
- **Sin comprobar:** el texto nuevo de las lecciones lo revisa el usuario; celular real, iPhone y audio de los tres juegos a oído; el camino con una cuenta real en producción.

## O23 · «Lee la partitura» se archiva y entra «Lee los compases» (2026-11-24)

**Decisión del usuario.** Quien aprende no escribe partituras: escribir con la notación de Acordia es trabajo del equipo editorial. Ese juego servirá más adelante para un onboarding privado.

- **Archivado:** `lo-read-chart` queda en `packages/` con sus pruebas y una nota de archivado (`metadata.json` y README), sin carpeta nueva. Ya no se importa ni en Aprende ni en el playground.
- **Nuevo OA `lo-read-bars` («Lee los compases»):** enseña a leer la grilla que ve quien toca un tema: la casilla es un compás; el reparto de tiempos (el ancho de cada parte es su duración); el orden de lectura (por filas, de izquierda a derecha); el arco (ligado), el acorde en gris (repite el compás anterior) y el ícono de silencio; el «× 2» de una sección; y la clave de tiempo (4/4 y 3/4). Una de cada diez preguntas es de oído (suena un compás con clic y se elige la casilla que lo dibuja). Las figuras se dibujan como las del sitio y **no aparece texto de partitura** (`%`, `_`, `.`, guiones). 6/8 queda fuera.
- **Aprende:** la lección `lee-la-partitura` se reemplaza por `lee-los-compases` en la misma posición (sigue en diez lecciones de seis diapositivas). El avance guardado de la lección vieja no cuenta en la ruta.
- **Sin comprobar:** el texto de la lección, el oído del juego y celular real, a cargo del usuario.

## O24 · Ruta Intermedio: diez lecciones, diez juegos, identidad propia y fondo animado (2026-11-24)

**Decisión del usuario.** Una segunda ruta, «Intermedio», para poder tocar los temas de nivel `medio` de la Biblioteca en su versión Original. Se construyó en dos pasos con revisión local: primero las diez lecciones (solo diapositivas) y, aprobadas, los diez juegos.

- **Qué se midió (sin datos de canciones en el repo, que es público):** la publicación vigente tenía 49 temas, 29 de nivel `medio`. Solo 1 de los 29 usa únicamente mayores, menores y `X5`. Acordes por número de temas `medio`: `7` 18, `m7` 16, `maj7` 13, `6` y `m6` 12, `dim7`/`m7b5`/`aug` 8, `sus` 5, tensiones 11 en total, novenas 4, `6/9` 3, `add9` 3; 13 de los 29 llevan acordes con bajo. El 74,8 % de los acordes que suenan son mayores, menores o `X5`; el 3,5 % sale de la tonalidad del tema y 18 de 29 temas no salen nunca. Mediana de 9 acordes distintos por tema.
- **Las diez lecciones** (6 diapositivas cada una, con diagramas de guitarra y botón «Oír»): cejilla, séptimas, maj7 y 6, acordes con bajo, acordes de paso, sus y add9, novenas y 6/9, tensiones, la tonalidad y estudiar un tema Original. Al terminar la lección 8 quedan cubiertos los acordes de los 29 temas `medio` (y de los 5 `avanzado` y los 15 `inicial` en su versión Original).
- **Diez juegos (un OA cada uno, con portada, README y pruebas):** `lo-barre-chords`, `lo-sevenths`, `lo-maj7-sixths`, `lo-slash-chords`, `lo-passing-chords`, `lo-sus-add9`, `lo-ninths`, `lo-tensions`, `lo-tonality` y `lo-study-song`. Comparten `packages/chord-core` (teoría de acordes con `tonal`, de donde salen las notas bien escritas, el sonido y las alternativas; y la pieza de juego que convierte una pregunta «de datos» en la pantalla del kit). Cada OA exige al anterior (relación `requires`), así que el playground recomienda el orden. Todas las preguntas son sintéticas; varias llevan sonido y la última (`lo-study-song`) clasifica acordes en familias y plantea situaciones de estudio.
- **Eyebrows sin nombres de acorde:** la tarjeta pone el título pequeño en mayúsculas y «Fm» se leía «FM» (mayor). Los títulos pequeños no llevan símbolos de acorde.
- **Identidad visual por ruta (solo tokens del tema):** Básico en oro y nodos redondos; Intermedio en jade, nodos de esquinas redondeadas y línea de trazos. Pantalla de rutas con tarjetas, número de nivel y etiqueta de orientación («Empieza aquí», «Después del Básico», «Siguiente nivel»); no bloquea ninguna.
- **Fondo animado del hilo (`backdrop.js`):** pentagrama tenue y ~30 figuras SVG que flotan despacio, distintas por ruta (notas y alteraciones en Básico; diagramas, púas y nombres de acorde en Intermedio). Solo CSS; sin movimiento con `prefers-reduced-motion`.
- **Las lecciones sin juego siguen soportadas** (`oa` opcional; no cuentan para estrellas) aunque hoy todas tienen uno, y `npm run dev:preview` abre Aprende sin sesión para revisar en local (solo si se define `VITE_LOCAL_PREVIEW`; el pipeline no la define).
- **El servidor no cambia:** el avance acepta `intermedio` y los ids de lección (≤ 24 letras y guiones), y los límites (20 rutas, 200 lecciones) alcanzan.
- **Sin comprobar:** el texto de las 60 diapositivas y la teoría de los juegos los revisa el usuario durante unas dos semanas de pruebas de punta a punta; los números de dedos de algunos diagramas (formas armadas a mano; en los complejos van sin dedos); el oído de las preguntas «de oído»; celular real e iPhone; la ruta con una cuenta real en producción.

## O25 · Aprende sin sesión salta directo a entrar (2026-11-25)

**Contexto:** sin sesión, Aprende mostraba «Entra para aprender» con un botón que llevaba a `/entrar.html`: dos pasos.
**Decisión:** `main.js` redirige con `location.replace` a `/entrar.html?volver=/aprende/<ruta>`; la página de entrada devuelve a la misma ruta al terminar. La pantalla queda de respaldo. Sin cambio en «Un paso más» (falta aceptar el aviso) ni en «Entrar de nuevo» (sesión no reconocida), que explican algo. Comprobado con una compilación de prueba y Firebase simulado sin usuario: de `/aprende/` y de `/aprende/#/basico/ritmo` va a entrar con la ruta intacta.

## O26 · Panel de diagnóstico de audio en Aprende, solo con `?debug=audio` (2026-12-02)

**Contexto:** una persona en iPhone bloqueó el celular mientras jugaba en Aprende; al volver el sonido no regresó y recargar no lo arregló. Es el mismo patrón del pendiente 20 del control (bug de audio en iPhone, RD15). Aprende no tenía diagnóstico; solo el playground (O10). El código reanuda el contexto en cada gesto (`installGestureUnlock`) pero no registra qué pasa con `resume()` ni escucha el ciclo de vida de la página.
**Decisión:** instrumentar, no arreglar. `packages/audio` suma `diagnostics.js` (registro de los últimos 200 eventos en `sessionStorage`, sobrevive a recargar) y `debug-panel.js` (panel plegable con tres pitidos: contexto de la página, contexto nuevo y `<audio>`; «Se oyó» / «No se oyó»; «Copiar registro»; «Limpiar»). Aprende lo monta con sus pruebas «Guitarra (A)» y «Efecto».
- **Solo con `?debug=audio`** (la bandera queda en `sessionStorage`; `?debug=off` la quita). Sin ella no se instala ningún oyente ni se escribe nada: el comportamiento de todos los demás es idéntico (prueba), para no influir en un fallo que aún no entendemos.
- El registro guarda solo nombres de evento, estados del audio y tiempos; una lista cerrada de claves (`sanitize`) descarta todo lo demás. Nunca cuenta, correo, lección, avance, rutas ni `userAgent`. Nada sale del navegador: la persona copia y envía.
- Eventos: `create`, `statechange`, `resume-call`, `resume-ok`, `resume-error`, `resume-pending` (sin respuesta en 1,5 s), `visibilitychange`, `pageshow`, `pagehide`, `freeze`, `test`, `heard`.
- El panel del playground no se toca (adaptador antes que reescritura); migrarlo al panel común queda opcional.
**Lectura esperada:** si el contexto nuevo y el `<audio>` tampoco suenan, la sesión de audio de Safari está atascada y el arreglo no puede estar en nuestro código; si solo falla el contexto de la página, sí.
**Límite:** sin sesión, la redirección a entrar (O25) pierde el `?debug`; hay que abrir el enlace con la sesión ya iniciada.
**Fuera de alcance:** cualquier arreglo del sonido (recrear el contexto, reintentos al volver a la pestaña).

## O27 · `resume()` en cada gesto, aunque el contexto diga «running» (2026-12-03)

**Contexto:** el panel de O26 reprodujo el fallo en dos registros de un iPhone (salir a WhatsApp y volver): el contexto se mantiene en `running`, **no hay ningún `statechange`, `resume-pending` ni `resume-error`**, y aun así el sonido no vuelve. Nuestro `resumeAudio()` solo llamaba a `resume()` si `state !== "running"`, así que nunca lo reintentaba. El reproductor de render no sufre el fallo; leyendo su código (`acordia.js`) llama a `ctx.resume()` en cada ▶ sin mirar el estado (`AL.resume`) y se detiene al ocultarse la página.
**Decisión (paso 1, a prueba):** `resumeAudio()` llama a `resume()` en cada gesto, también con el contexto en `running`. Es el cambio mínimo que imita esa diferencia. Nada más cambia el comportamiento. El diagnóstico (solo con `?debug=audio`) suma: estado de la sesión de audio (`navigator.audioSession.state` y su `statechange`), `currentTime` y una comprobación de si el reloj del contexto avanza (al volver a la pestaña y tras cada `resume()` anotado), y el panel muestra el reloj y la sesión.
**No sabemos** si un `resume()` sobre un contexto «running» reactiva la salida en iOS: es la prueba más barata, no una conclusión. **Si no basta (paso 2):** `suspend()` + `resume()`, o recrear el contexto y volver a decodificar las muestras del sampler, decidido con el registro nuevo.
**Criterio de cierre:** una persona repite el escenario en un iPhone real (WhatsApp y volver) y el sonido vuelve. Sin eso queda pendiente.

## O28 · Vigilar el reloj del contexto tras reanudar y recuperar el audio (2026-12-03)

**Contexto:** con O27 (`resume()` en cada gesto) el usuario mejoró, pero su siguiente registro mostró otro estado: tras varios cambios a WhatsApp el contexto pasó `interrupted` → `suspended`; a +89,7 s `resume()` resolvió bien y el estado volvió a `running`, **pero el reloj no avanzó más** (al final marca 31,92 s: justo el tiempo que corrió antes). Un contexto **nuevo** (prueba «contexto nuevo») tampoco corría (su oscilador nunca terminó) y un `<audio>` HTML sí sonó. Es decir: Web Audio muerto en toda la página, no solo nuestro objeto. En ese iOS `audioSession.state` es `undefined`.
**Decisión (paso 2, a prueba):** tras un gesto que reanuda el contexto cuando no corría, la pestaña acaba de volver o una verificación anterior halló el reloj quieto, se espera 400 ms y se comprueba que `currentTime` avance. Si no, se intenta recuperar en orden, comprobando el reloj tras cada paso: (1) `audioSession.type` a `auto` y de nuevo `playback`, un `<audio>` silencioso y `resume()`; (2) `suspend()` y `resume()`. Si nada funciona, `onAudioStuck(true)` y Aprende muestra un aviso discreto («El sonido se detuvo. Cierra esta pestaña y ábrela de nuevo.»); si luego el reloj corre, se quita. Un intento a la vez, 3 s entre vigilancias y 3 recuperaciones fallidas como tope. La vigilancia vale para todos; el registro de cada intento (`clock`, `recover`) es solo con `?debug=audio`.
**No se recrea el contexto:** el contexto nuevo también estaba mudo, así que no se esperaba que sirviera.
**Riesgo / no sabemos:** que reactivar la sesión con un `<audio>` despierte Web Audio es una hipótesis (no hay evidencia directa), y `play()` del `<audio>` ocurre ~400 ms después del gesto: iOS puede rechazarlo (queda en el registro como error). Los pasos se miden uno a uno con el registro.
**Criterio de cierre:** una persona repite el escenario en un iPhone real (WhatsApp y volver varias veces, hasta llegar a `suspended`) y el sonido vuelve, o el aviso aparece. Sin eso queda pendiente.

## O29 · Aprende como escuela: una portada con el instrumento, las rutas y los guías; las rutas con cuenta (2026-12-09)

**Contexto:** el control decidió que Acordia Aprende reúne cursos, guías y seguimiento, y que el sitio queda para tocar (C77,
con el prototipo aprobado en `labs/acordia-aprende/` del control). Los cursos de Acordia son guitarra, teclado y bajo, con las
mismas rutas; guitarra y teclado los da el Equipo Acordia, que tiene perfiles privados (C79); cada guía externo se publica
solo con todos sus datos y su autorización escrita. Una primera versión con una página por curso se reemplazó, antes de
mezclarse, por una sola portada: el instrumento se elige una vez y los juegos se adaptan a él (O30; decisiones del usuario
del 2026-12-09, registradas en el control bajo C77).
**Decisión:**
- **Una portada, sin páginas de curso:** primero «¿Con qué instrumento quieres aprender?» (Guitarra, Teclado, Bajo); con el
  instrumento elegido, «Tu instrumento: X · cambiar», las rutas Básico e Intermedio de ese instrumento y, debajo, cómo
  profundizar con sus guías. Los tres instrumentos están desde el inicio, aunque el bajo aún no tenga guía publicado.
- **Direcciones:** `#/` es la portada; `#/ficha/<instrumento>`, `#/guias` y `#/guias/<id>` son nuevas. `#/basico`,
  `#/intermedio` y sus lecciones no cambian, para que «Mi cuenta», «Aprende teoría» y «Continuar» del sitio sigan sirviendo.
  Si se entra a una ruta sin haber elegido instrumento, se pide antes de mostrarla.
- **El instrumento se guarda en el dispositivo** (`aprende-instrumento` en `localStorage`), no en la cuenta. **El avance es
  uno solo** para los tres instrumentos: la API de avance (S103) no cambia.
- **Públicas sin cuenta:** la portada, las fichas y Guías. Las rutas y las lecciones siguen pidiendo cuenta y saltan a entrar
  (O25). **Reemplaza en parte O25:** sin la marca de sesión (`acordia-session`, S105) no se carga Firebase, así que quien no
  tiene cuenta no hace ninguna llamada a Google más allá de las fuentes, igual que en los temas del sitio.
- **La escuela se arma con lo publicado** (`src/school.js`, lógica pura): el Equipo Acordia es una entidad fija (guitarra y
  teclado, `contacto@acordia.io`) y los guías externos vienen de `/guides.json` del sitio (paso 3 del carril de la escuela), leído sin sesión y validado
  como dato no confiable (`src/guides.js`); si falla, queda el equipo. Un instrumento tiene clases si algún guía lo enseña
  (bajo incluye contrabajo); **un instrumento sin guía publicado no muestra nada sobre clases** (hoy, el bajo). Un instrumento
  sin rutas (saxo) es la ficha de sus guías; una ficha sin guías vuelve a la portada sin aviso.
- **Contacto:** el equipo, por correo con el asunto y el saludo según el instrumento (E8 del control); día, hora y plataforma
  se acuerdan caso a caso (E9). Cada guía externo, por su WhatsApp con un saludo según el instrumento. «Consulta precio por
  interno» en todos; la clase se acuerda y se paga directo con el guía.
- **Sin juegos libres:** los juegos se juegan solo dentro de las rutas, con cuenta; la portada no enlaza al playground
  (O31).
- **Cabecera:** título «Acordia Aprende», pestañas Escuela | Guías | Volver a tocar, «Entrar» sin sesión y «Mi cuenta» con
  ella; el pie empieza con «Acordia Aprende» y nombra las muestras de guitarra, piano y bajo.
- **Vista previa local:** `?sesion=no` la muestra sin cuenta y `?guias=prueba` suma dos guías inventados (números del rango
  ficticio 555-01xx) para ver las clases de bajo y la ficha de saxo. No quedan en el paquete de producción.
**Fuera de alcance:** el seguimiento 1 a 1 y el material extra de los aportes (C78), que esperan el carril de aportes.
**Depende de:** `/guides.json` en el sitio (paso 3 del carril; su número de decisión se asigna en el sitio). Hasta que exista responde 404 y la escuela muestra solo al equipo.

## O30 · El instrumento como dato de entrada de los juegos y de las lecciones (2026-12-09)

**Contexto:** los juegos y las rutas eran los mismos para todos, pero tres juegos («Eco en el mástil», «Manos de acorde» y
«Cejilla en movimiento») y sus lecciones solo tenían sentido en la guitarra. El usuario pidió mantener las mismas rutas y los
mismos juegos y que cada juego, donde corresponda, reciba el instrumento para ajustar lo que muestra.
**Decisión:**
- **Contrato:** `mount(elemento, { …, instrument })` con `"guitar" | "keyboard" | "bass"`; si no llega, guitarra. Los
  juegos que no dependen del instrumento lo ignoran. Utilidades en `lo-kit` (`instrument.js`): `instrumentId` (acepta
  también guitarra, teclado y bajo), `forInstrument`, `gameInstrument`, `closeVoicing` y los nombres por instrumento.
- **Metadatos por instrumento:** `variants.keyboard` y `variants.bass` en `metadata.json` reemplazan lo que traen de
  `general`, `educational`, `pedagogy` y `relation` (`forInstrument`). Un juego que enseña lo de un solo instrumento lo
  declara con `fixedInstrument` y se monta siempre con ese («Pulso», que enseña los golpes de la guitarra del reproductor).
- **Los tres juegos de guitarra, en tres versiones:**
  - «Eco en el mástil» → en teclado, **«Eco en el teclado»** (la misma nota en la otra octava; una octava por teclado, lado a
    lado o una sobre otra en el celular) y en bajo, el mástil de cuatro cuerdas.
  - «Manos de acorde» → en teclado, los acordes en las teclas; en bajo, los arpegios en diagramas de cuatro cuerdas.
  - «Cejilla en movimiento» → en teclado, **«El acorde en movimiento»** (mover todas las teclas lo mismo); en bajo,
    **«Patrones en movimiento»** (los patrones con la raíz en la 4ª y en la 3ª cuerda).
  Cada versión tiene su portada (`cover-keyboard.svg`, `cover-bass.svg`), su ejemplo y sus textos.
- **Lecciones por instrumento** (`apps/aprende/src/lessons`): `variants.keyboard` y `variants.bass` cambian título, resumen y
  diapositivas (todas o solo algunas, por índice); `lessonFor` y `pathFor` las aplican. Los diagramas de acordes de guitarra
  se convierten solos: en teclado, la posición cerrada en las teclas; en bajo, el arpegio. Una prueba exige que en teclado
  ninguna lección ni la portada de su juego hable de cuerdas, trastes, cejilla o mástil (salvo para comparar con el piano), y
  que en bajo no hable de la 5ª o 6ª cuerda ni de cejilla.
- **Sonido por instrumento** (`createInstrumentSound` en `packages/audio`): guitarra de nailon; **piano** en teclado; **bajo
  eléctrico** en bajo para notas y arpegios, y los acordes con la guitarra y la raíz en el bajo (como el reproductor del
  sitio). Las notas escritas para guitarra o teclado se bajan por octavas al registro del bajo (`fitBass`). Cada persona baja
  solo las muestras de su instrumento (en bajo, también las de guitarra para los acordes). Muestras FluidR3_GM (CC BY 3.0),
  de la conversión de gleitz/midi-js-soundfonts, en `apps/playground/public/samples/` (las baja `scripts/fetch-samples.sh`).
- **Los juegos neutros siguen siendo uno solo:** suenan con el instrumento elegido, y sus textos se dejaron neutros (por
  ejemplo, «suena completo» en vez de «rasgueado»; «cada 3 semitonos» en vez de «cada 3 trastes»).
- **Playground (solo local, O31):** selector Guitarra | Teclado | Bajo sobre el mapa, también por `?instrumento=`, recordado
  en el dispositivo (`pg-instrumento`); cambia títulos, portadas y sonido.
**Corregido de paso:** el aviso de «sonando» del bajo junta dos samplers y partía en «quieto»; un juego que se abría mientras
algo seguía sonando dejaba los botones «Oír» bloqueados para siempre. Ahora parte del estado real.

## O31 · Solo se juega en Acordia Aprende, con cuenta: el playground deja de publicarse (2026-12-10)

**Decisión del usuario.** «Eliminemos los juegos libres: solo se puede jugar en Acordia Aprende, y solo con inicio de sesión».
Elegido entre retirar el playground o solo quitar el enlace: se retira. **Reemplaza C25 del control** (el playground de
GitHub Pages seguía abierto, como vitrina) **y en parte C16** (el repo sigue público, sin GitHub Pages).
- **Aprende:** la portada ya no tiene «¿Solo quieres jugar?» ni enlaza al playground. Una prueba impide volver a enlazarlo.
- **Pipeline:** sin el job de GitHub Pages; queda tests -> build -> publicar Aprende. El playground se sigue compilando como
  comprobación (es el único que monta todos los juegos, también los que no están en una ruta).
- **GitHub Pages:** se despublica después de mezclar este cambio, para que ningún despliegue lo vuelva a publicar.
- **El playground queda para desarrollo local** (`npm run dev`), con el selector de instrumento de O30.
- **Efectos aceptados:** «Pulso» (`lo-strum-rhythm`) y el archivado `lo-read-chart` no están en ninguna ruta, así que ya no se
  pueden jugar en ningún lugar publicado. Los récords que el playground guardaba en cada navegador se pierden. El código sigue
  público (CC BY 4.0): cualquiera podría compilarlo por su cuenta; eso no se impide.


## O32 · La librería de juegos sigue pública y Acordia Aprende pasa al site (2026-12-11)

**Decisión del usuario.** Los juegos (`packages/*`) son una librería pública, y cada quien elige qué hacer con ellos; la app
**Acordia Aprende** (lecciones de derechos reservados, cuenta y avance) es de Acordia y va **privada, dentro de `acordia.io`**:
el site pasa a **consumir** la librería y a servir `/aprende/` él mismo. **Reemplaza en parte C20, C21 y C44 del control** (Aprende
como archivos estáticos de este repo en Firebase Hosting).
- **Registro (de a una):** los paquetes `@saul-music/*` se publican en **GitHub Packages** (gratis para paquetes públicos; el
  registro pide token de lectura: en el CI del site basta el `GITHUB_TOKEN`). Se descartaron el npm público y clonar el repo.
- **Versiones:** todos los paquetes pasan de `0.0.0` privados a `0.1.0` públicos y sus dependencias internas a `^0.1.0`. El
  pipeline publica solo las versiones que faltan (`scripts/publish-packages.mjs`); una versión publicada no se sobrescribe.
- **Este repo:** sin `apps/aprende`, sin `deploy-hosting.mjs`, sin job de Hosting, sin WIF (`GCP_SA_APRENDE`,
  `GCP_WIF_PROVIDER`) ni `FIREBASE_SITE_API_KEY`. Pipeline: tests -> build -> publicar paquetes. El playground sigue local (O31).
- **URL:** sigue `acordia.io/aprende/`. El corte no cuida la continuidad (el sitio es solo family).
- **Historial:** no se reescribe; las lecciones de derechos reservados ya estuvieron en el árbol público y quedan en el historial.
- **Paquetes nuevos (2026-12-12):** nacen privados y no hay forma de evitarlo (ni `publishConfig.access`, ni la API, ni un ajuste de la
  organización; la casilla «Public» de Packages solo permite hacerlos públicos). Tras publicar, el pipeline revisa la visibilidad
  (`scripts/check-visibility.mjs`) y **falla** con el enlace de ajustes de cada paquete privado. Si la API no deja leerla, solo avisa.

## O33 · Un ligado es solo su arco, como en el sitio (2026-12-14)

El sitio dejó de repetir el acorde en los ligados (RD83 de la librería de render). «Lee los compases» (`lo-read-bars` 0.1.1) dibuja
igual: solo el arco, y la explicación ya no dice que el acorde «se ve atenuado».

## O34 · Lo pedido junto suena junto, y las muestras se bajan antes (2026-12-15)

Sale del análisis de Aprende del control (`docs/analisis-aprende.md`, sección A): con las muestras sin bajar, el primer sonido
«sonaba raro» porque cada nota esperaba su muestra y sonaba al llegar.

- **Grupos:** todo lo que se pide en el mismo instante (un acorde, un arpegio, la guitarra y la raíz del bajo, el clic y el acorde
  de «Lee los compases») espera todas sus muestras y parte desde una sola hora (el reloj del contexto más 20 ms). El grupo es común
  a todos los samplers, que comparten el contexto. Si una muestra falla, el resto suena y esa se vuelve a pedir la próxima vez.
- **«Sonando»** cuenta desde que se pide hasta que termina de verdad, también mientras espera sus muestras (antes se apagaba antes
  de sonar y los botones de los juegos se desbloqueaban).
- **`prefetch()`** baja las muestras (de a 6) sin crear ni reanudar el contexto de audio: se puede llamar antes de cualquier gesto
  sin despertar la vigilancia de O28. `preload()` las decodifica (tras un gesto) usando lo ya bajado. `progress()` y
  `onProgress()` dan el avance; `isReady()` dice si todo está listo. `play`, `chord`, `sequence` y `click` devuelven la promesa de
  su hora de inicio. Los juegos no cambian.
- Con `?debug=audio` el registro anota cuándo se bajaron y quedaron listas las muestras (claves nuevas `loaded`, `total`, `ms`).
- `@saul-music/audio` 0.2.0; `lo-fretboard-notes` 0.1.1 solo por el rango de su dependencia. Cuándo se bajan las muestras lo
  decide Aprende (S169 del site).

## O35 · El instrumento dibujado y tocable, en un paquete propio (2026-12-15)

Paso 2 de las correcciones de Aprende (C87 del control): las diapositivas suman el instrumento elegido para tocarlo.

- **`@saul-music/instruments` 0.1.0**, paquete nuevo (no es un juego: sin `metadata.json` ni `mount`). Un paquete aparte y no
  `lo-kit`, porque cambiar el kit obligaría a republicar los 23 paquetes que lo usan.
- **El mástil** sale de «Eco en el mástil» (`lo-fretboard-notes` 0.1.2) y suma un **tramo de trastes** (`frets`, por ejemplo 0 a 3):
  un tramo corto conserva el ancho de cada traste, y uno que no parte en 0 no dibuja la cejuela. Los lugares que se tocan son
  `{ string, fret }` en cualquier cuerda; con `roving`, un solo lugar entra en el orden de tabulación y las flechas recorren el
  mástil (para no sumar 24 paradas de Tab). El juego le pone sus clases (`lo-fn__board`) y su estilo no cambia: el SVG y las
  capturas en guitarra y bajo, a 1.280 y 390 px (ejemplo, pregunta y respuesta), salen idénticos a los de antes, en el
  playground y dentro de Aprende.
- **`instrumentFigure()`**, la figura de una diapositiva, escrita con notas y no con posiciones (vale en guitarra, bajo y teclado):
  - `explore`: las notas van marcadas; tocar cualquier lugar lo hace sonar y dice su nombre y dónde está («C · se dice Do (5ª
    cuerda, traste 3)»).
  - `try` («Escúchala» en Aprende; primero se llamó «Pruébalo», que en Chile no suena bien): pide una nota, sin puntaje ni
    marcas. Un error dice qué se tocó y deja intentarlo otra vez; el acierto se marca en verde con todos sus lugares del tramo;
    «Ver la respuesta» los muestra. En el teclado, en este modo las teclas dicen su lugar («Tecla 3 de 12») y no su nombre, que
    sería la respuesta.
  - Cada sonido se escribe como lo pide la lección (Bb sigue siendo Bb y no A#); lo que no pidió, con sostenido.
  - El foco vuelve al lugar tocado solo si se tocó con el teclado.
- **Fuera de este paso:** dibujar la forma de un acorde en el mástil, cuerda por cuerda (lo pedirá «Manos de acorde»).

## O36 · La «A» de una tabla es nota, y un arreglo del kit no obliga a republicar todo (2026-12-15)

Pedido del usuario al revisar la lección piloto de C87: en la tabla de equivalencias de «Do es C», la «A» salía como texto y las
demás letras como notas.

- **Causa:** `notesIn` (`lo-kit`, `notes.js`) toma una «A» mayúscula que abre el texto o una oración por la preposición del
  español («A veces…», «A 4 medios tonos…») salvo que le siga una lista con guion, flecha, punto medio o coma, o una palabra como
  «mayor». Cada celda de una tabla es un texto aparte, así que la celda «A» no tenía nada después y quedaba como preposición. Lo
  mismo pasaba con listas separadas solo por espacios («A C E», «…que Am7: A C E G.») y con «A, en movimiento». Medido en las 709
  frases de las lecciones de Aprende: 10 lugares, todos de ese tipo.
- **Regla nueva:** la preposición siempre va seguida de una palabra. Si tras la «A» el texto termina o viene un signo, es nota, y
  una lista también puede separarse solo con espacios. En las 709 frases corrige los 10 lugares y no cambia ningún otro («A
  veces», «A 4 medios tonos» y «Aísla» siguen como texto). `lo-kit` 0.1.1.
- **Versiones internas:** hasta ahora cada paquete debía pedir exactamente `^` y la versión actual de otro paquete del repo, así
  que un arreglo del kit obligaba a publicar de nuevo los 25 paquetes que lo usan. Desde aquí basta un rango `^` que **incluya** la
  versión actual (en 0.x, el mismo número del medio): `^0.1.0` acepta `lo-kit` 0.1.1. Un cambio que rompa la compatibilidad sigue
  subiendo el número del medio y obliga a mover los rangos.

## O37 · «Do es C» se juega en tu instrumento (2026-12-16)

Segundo arreglo del recorrido Básico de C87, con el plan aprobado por el usuario: el juego de «Do es C» dibujaba siempre un
teclado, aunque se aprendiera en guitarra o en bajo, y no usaba el instrumento elegido.

- **Pregunta nueva, «Encuentra la nota» (4 de cada 10):** «Toca C» en tu instrumento. En guitarra y bajo, todas las cuerdas del
  traste 0 al 3, donde están las siete notas naturales; en el teclado, una octava sin letras. Solo se piden naturales. Cuenta el
  primer toque y suena lo que se toca. Al acertar se marcan todos los lugares de la nota; al fallar, el mensaje dice qué se tocó
  y dónde («Esa es E (1ª cuerda, al aire). D está en los lugares marcados.»).
- **Las preguntas de letra y de nombre (2 de cada 10 cada una)** muestran la nota marcada en tu instrumento, del traste 0 al 4 en
  el mástil (ahí están las doce); antes de responder, la marca dice «?» si delataría la respuesta. **Antes y después (2 de 10)**
  conserva su anillo de letras. La portada del juego muestra las siete notas en tu instrumento. Los metadatos traen variantes
  por instrumento (O30): la etiqueta pasa de «Teoría» a «Guitarra», «Teclado» o «Bajo», y el objetivo, la actividad, la
  evaluación y un quinto contenido («En tu guitarra…») hablan del instrumento.
- **Responder tocando una figura (`lo-kit` 0.1.2):** el cuestionario de alternativas acepta `answerOn` en lugar de `choices`: una
  figura que se toca y llama a `answer(ok, { text })` una vez. Un Enter que ya atendió la figura (sobre un traste) no pasa a la
  pregunta siguiente. Los otros 11 juegos de alternativas no cambian (mismo dibujo, comparado antes y después).
- **El instrumento para los juegos (`instruments` 0.1.1):** `drawInstrument` dibuja el instrumento elegido con su tramo, marcas y
  lugares tocables (lo usan la figura de las diapositivas y este juego), más `placeName` («5ª cuerda, traste 3») y `focusPlace`.
  Las figuras de la lección piloto salen idénticas. El playground carga `instruments/style.css`, como Aprende.
- **Arreglos del kit vistos al probarlo (`lo-kit` 0.1.2):**
  - La «C» de «¿Cómo…?» salía como nota (ya anotado en el site): la regla no sabía que una letra con tilde es parte de la
    palabra. Ahora sí; en los 1.316 textos de lecciones y metadatos cambian 21, todos arreglos («Cómo», «Básico», «Dónde»,
    «Fíjate», «Fórmula»).
  - «A se dice La», «A está…» y «A (La)» salían como texto: la regla ya listaba «está», pero `\b` no ve el final de una palabra
    que termina en tilde. Ninguno de los 1.316 textos cambia; «A sentir», «A estas alturas» y «A esa nota» siguen como texto.
  - En el teclado, la marca de error se pintaba roja con la letra también roja (no se leía): pasaba en «Eco en el teclado» (su
    «✕») y en «Escúchala» de la lección. Ahora la tecla y el círculo van en rojo y la letra oscura encima, como en el mástil.
- **Versiones:** `lo-kit` 0.1.2, `instruments` 0.1.1 y `lo-american-notation` 0.1.1, sin publicar: la rama acumula los arreglos
  de los diez juegos de Básico antes de un solo PR (C87).

## O38 · Lecciones 2 y 3 del Básico: «Ladrillos de la armonía» y «Enarmonía» (2026-12-16)

Tercer arreglo del recorrido Básico de C87. El usuario decidió de a una: dos lecciones con un objetivo cada una, los nombres, E#
solo como curiosidad y reconocer los dos nombres de cada tecla negra con una sola regla (la tonalidad decide).

- **`lo-intervals` 0.2.0, «Ladrillos de la armonía»** (antes «El misterio de E#»; el id del paquete no cambia): tres preguntas en
  tu instrumento.
  - **Toca la distancia (4 de cada 10):** «Medio tono arriba de E» (o un tono, arriba o abajo) con la nota de partida marcada. Vale
    cualquier lugar con esa altura exacta; si se toca la nota correcta en otra octava, el mensaje lo dice.
  - **Cuenta los medios tonos (3 de 10):** dos notas marcadas en una cuerda o en el teclado (de 1 a 5 medios tonos) y cuatro
    alternativas; al responder se numeran los pasos.
  - **De oído (3 de 10):** suenan dos notas, una tras otra y juntas; se elige entre 3ª menor, 3ª mayor, 5ª justa y octava.
  - Sale `tonal`: la teoría usa la de `instruments`.
- **`lo-enharmonic-spelling` 0.2.0, «Enarmonía: mismo sonido, otro nombre»** (antes «Nombra bien la nota»): mitad «Toca Eb»
  (o D#: el mismo lugar) y mitad «¿Qué otro nombre tiene?» con la tecla marcada. Ya no pregunta por E#, B#, Cb ni Fb; quedan en
  los metadatos como curiosidad. Se retira «subiendo #, bajando b».
- **`instruments` 0.1.1, «toca la nota» compartido:** `tapAnswer` (el dibujo que se toca para responder, con las marcas de
  acierto y de error) pasa de «Do es C» a la librería y lo usan los tres juegos; «Do es C» sale idéntico (60 de 60 rondas). La
  figura de las diapositivas suma `given` (notas de partida marcadas) y `prompt` (una consigna que no nombra la nota pedida).
- **`lo-kit` 0.1.2:** una marca del teclado puede llevar los dos nombres de una tecla («C#/Db»), uno sobre el otro.
- **Portadas y metadatos nuevos** en los dos juegos, con variantes de teclado y bajo (O30). `lo-arpeggios` pasa a 0.1.1 y
  `lo-fretboard-notes` (0.1.2, ya sin publicar) solo cambian el nombre de su prerrequisito.
- **Sin publicar:** la rama acumula los arreglos de los diez juegos de Básico antes de un solo PR (C87).


## O39 · Lección 4 del Básico: «Eco en el mástil» por todo el mástil y en tres preguntas (2026-12-16)

Cuarto arreglo del recorrido Básico de C87. El usuario decidió de a una: todo el mástil por etapas (no solo las cuerdas 6 y 5) y
tres tipos de pregunta mezclados.

- **`lo-fretboard-notes` 0.2.0, «Eco en el mástil»** (en teclado «Eco en el teclado»; el id del paquete no cambia): diez preguntas
  en tres etapas.
  - **Etapas:** rondas 1 a 4 con notas naturales hasta el traste 5; 5 a 7, naturales hasta el 12; 8 a 10, con sostenidos y
    bemoles (la mitad de las veces). En el teclado: blancas de una octava, después dos octavas y al final las negras.
  - **Toca la nota (4 de 10):** «Toca G en la 4ª cuerda», con la cuerda destacada. La misma nota en otra cuerda es un error que lo
    dice («Esa es G, pero en la 6ª cuerda»). En el teclado, «en la 2ª octava» desde la etapa 2.
  - **¿Qué nota es? (3 de 10):** un traste o una tecla marcada y cuatro alternativas, cercanas a la respuesta y escritas con el
    mismo signo que la pregunta: nunca aparecen los dos nombres de una tecla negra.
  - **El eco (3 de 10):** una nota marcada sin nombre, para tocarla en la cuerda destacada o en la otra octava; al responder se ve
    su nombre y su relación de octava. Tocar la marcada solo la hace sonar. En el teclado no hay eco en la etapa 1 (una octava).
  - **La explicación** recorre la cuerda desde el aire («En la 4ª cuerda, desde D al aire: E en el 2, F en el 3 y G en el 5») o,
    en el teclado, ubica la tecla por los grupos de negras («F# es la 1ª negra del grupo de tres»).
  - Sale `tonal`: la teoría usa la de `instruments`.
- **`lo-kit` 0.1.2:** el motor de preguntas le pasa a cada una su ronda (`makeQuestion(rng, { round, rounds })`), para las etapas.
- **`instruments` 0.1.1:** el dibujo destaca una cuerda (`highlight`) o un tramo del teclado (`zone`); `tapAnswer` los recibe,
  acepta las marcas de partida como función del estado (el «?» que se vuelve nombre) y lugares que solo suenan (`listenOnly`). La
  figura de las diapositivas acota sus marcas a unas cuerdas (`onStrings`) o unos trastes (`atFrets`), y destaca la cuerda si es
  una sola.
- **Metadatos y README** del juego nuevos, con variantes de teclado y bajo (O30); el ejemplo de la intro no cambia.
- **Sin publicar:** la rama acumula los arreglos de los diez juegos de Básico antes de un solo PR (C87).


## O40 · Cada pregunta de un juego cabe en la pantalla (2026-12-16)

Pedido del usuario al aprobar la lección 4 (C88): «en cada pregunta todo el contenido, el botón continuar, las opciones debe por
defecto caber en toda la pantalla sin scroll; el scroll solo debe usarse en casos excepcionales». Medido antes de tocar nada, en
Aprende, ninguna de las 200 preguntas de los 20 juegos cabía en un celular de 390 × 664 ni en un notebook de 1366 × 768. El usuario
decidió pantalla completa al jugar (en el site, S174), el comentario y «Siguiente» en una barra fija abajo y las figuras que se
achican hasta caber.

- **`lo-kit` 0.1.2, modo ajustado:** quien aloja el juego pone `data-lo-fit` en el contenedor y le da un alto fijo; el juego toma
  ese alto (`.lo-game--fit`, contenedor de consultas `lo`) y la pregunta se reparte en cuatro filas: marcador, tarjeta, figura con
  alternativas (la fila que cede) y la barra. Los tamaños de la tarjeta, las alternativas y el comentario siguen al alto del juego
  (unidades `cqh`). Sin el atributo, el juego se ve como antes (el playground).
- **`fit.js`:** tras dibujar cada pregunta, si no cabe, achica las figuras de la pregunta y de las alternativas (`max-height`, sin
  deformarlas) en proporción a su alto. Una figura que se toca no baja de lugares de 24 px (WCAG 2.5.8; un lugar chico cuenta por
  la distancia a su vecino, hasta 1,5 veces su lado); una que solo se mira, del 40 % o 64 px. Si aun así no cabe, el juego se
  desplaza: esa es la excepción. Antes de eso hay un paso intermedio: si las figuras ya no ceden (un comentario largo tras
  responder, una figura que no se achica), la pregunta se aprieta (`.is-tight`: tarjeta, alternativas, comentario y espacios más
  chicos, sin el rótulo del marcador) y las figuras se ajustan de nuevo. Se vuelve a ajustar al cambiar el alto (girar el
  teléfono) y al llegar las fuentes.
- **La barra de abajo:** el comentario arriba y, abajo, los botones para oír, «Reproduciendo…» y «Siguiente» a la derecha, en
  verde o rojo al responder. Queda fija abajo (`sticky`): si una pregunta no cabe, lo de arriba se desplaza y «Siguiente» sigue a
  la vista. «Reproduciendo…» va dentro de la barra, en un lugar reservado (en el teléfono, solo las barras animadas): aparece un
  instante después de dibujar la pregunta y no la mueve ni tapa «Siguiente»; en la portada y el resultado flota como antes. Si la
  pantalla crece después de ajustarla, se vuelve a ajustar.
- **Pantallas bajas (menos de 620 px de juego):** el resultado se compacta (sin «Resultado», estrellas y puntos más chicos) para
  que sus botones quepan, y la explicación apretada usa letra más chica.
- **El marcador en una fila** también en el teléfono (antes la pista bajaba a otra fila); el combo vacío no ocupa lugar.
- **Salir:** con `data-lo-exit="…"`, una ✕ en el marcador y «✕ Volver a la lección» en la portada y el resultado; avisan con el
  evento `lo:exit` y quien aloja el juego decide adónde ir.
- **`instruments` 0.1.1:** el mástil vertical de guitarra tiene trastes de 44 unidades, como la distancia entre cuerdas (antes 55):
  cada lugar queda cuadrado y el mástil completo mide 633 en vez de 760, lo que deja tocar los 12 trastes en el teléfono.
- **`lo-arpeggios` 0.1.1, «Escalera del acorde»:** la escalera es HTML de alto fijo (no un dibujo que se achique); en el modo
  ajustado sus peldaños siguen al alto del juego.
- **Los demás juegos no cambian ni se republican:** todo está en `lo-kit` e `instruments` (O36).
- **Sin publicar:** la rama acumula los arreglos de los diez juegos de Básico antes de un solo PR (C87).


## O41 · Lección 5 del Básico: «Escalera del acorde» en tu instrumento (2026-12-16)

Quinto arreglo del recorrido Básico de C87. El usuario decidió de a una: tres tipos de pregunta mezclados, en tu instrumento, y los
acordes que más usan los temas, por etapas (medido en los 100 temas de la publicación `20261216-030649-f8ec`, versión
Simplificada; el repo público solo guarda los nombres de los acordes y los conteos, nunca un tema).

- **`lo-arpeggios` 0.2.0:** diez preguntas en guitarra, bajo o teclado, en vez de un teclado para todos.
  - **Arma el arpegio (4 de 10):** la escalera vacía y el instrumento sin marcas; se toca la 1ª, la 3ª, la 5ª y la 8ª en orden y
    cada acierto suena y llena su peldaño. La escalera sube dentro de una octava desde la 1ª tocada. El primer error (otra nota)
    cierra la pregunta y marca lo que faltaba. No cuentan como error, solo avisan: una raíz tan aguda que la escalera no cabe
    arriba («busca una más grave»), la nota pedida en otra octava y volver a tocar una nota de la escalera.
  - **Toca la 3ª (3 de 10):** la raíz marcada en su lugar más grave con sitio para la escalera; la 3ª, la 5ª o la 8ª valen en
    cualquier lugar más agudo que ella. Tocar la raíz solo la hace sonar.
  - **¿Qué paso es? (3 de 10):** la raíz y otra nota marcadas, con cuatro alternativas fijas: 3ª, 5ª, 8ª y «No es del acorde» (una
    de cada cuatro veces la nota es una 2ª, una 4ª o una 6ª).
  - **Acordes por etapas:** rondas 1 a 4, G, A, D, C, E, Em y Am; 5 a 7, también F, B, Bm y Dm; 8 a 10, también F#m, C#m, Bb y F#
    (en las etapas 2 y 3, la mitad de las veces uno de los nuevos). Ya no salen Db, G#m ni las demás raíces que la Biblioteca casi
    no usa.
  - **Tramos:** guitarra hasta el traste 5, bajo hasta el 7 (la 8ª de D no cabe antes; en celular el mástil va vertical) y
    teclado de C3 a B4. En los tres, cada acorde de las etapas tiene una raíz desde la que cabe la escalera entera (probado).
  - Al responder suenan el arpegio y el acorde en tu instrumento; «Oír el arpegio» queda en la barra.
  - Los varios toques en orden viven en el juego: si «Arma el acorde» de la lección 7 los necesita, se mueven a `instruments`.
- **`instruments` 0.1.1:** la figura de las diapositivas acota sus marcas a lugares exactos (`places: [[cuerda, traste], …]`), para
  dibujar una escalera en una sola posición; con cuerdas y trastes por separado aparecían notas de más.
- **Metadatos y README** nuevos, con variantes de teclado y bajo (O30); la portada muestra el arpegio de C en tu instrumento.
- **Sin publicar:** la rama acumula los arreglos de los diez juegos de Básico antes de un solo PR (C87).

## O42 · Lección 6 del Básico: «Luz y sombra» con el oído y tu instrumento (2026-12-16)

Sexto arreglo del recorrido Básico de C87. El usuario decidió de a una: tres tipos de pregunta mezclados (de oído, en una
progresión y tocando la 3ª en tu instrumento) y por etapas, como la lección 5, con los mismos acordes (medidos en la publicación
`20261216-030649-f8ec`; el repo público solo guarda nombres de acordes y conteos, nunca un tema).

- **`lo-major-minor-ear` 0.2.0:** diez preguntas en guitarra, bajo o teclado, en vez de raíces al azar en un teclado.
  - **¿Mayor o menor? (4 de 10):** suena un acorde, junto y después en arpegio. Al responder se ve en tu instrumento, con la 3ª
    destacada, y suena el acorde opuesto para comparar.
  - **En una progresión (3 de 10):** suenan cuatro acordes y la casilla que suena se ilumina; hay que decir si el marcado («G?»)
    es mayor o menor. Las progresiones son sintéticas, de grados comunes en tono mayor (I–V–vi–IV, I–vi–IV–V, vi–IV–I–V,
    I–IV–V–I, I–ii–V–I, I–IV–vi–V, I–iii–IV–V), en los tonos cuyos acordes caben en la etapa. Solo se marca un acorde que no se
    repite: en I–IV–V–I, la otra casilla diría la respuesta. La mitad de las veces se pregunta por un menor.
  - **Toca la 3ª que oíste (3 de 10):** suena un acorde con su raíz marcada; vale su 3ª en cualquier lugar más agudo que la
    raíz. La otra 3ª se explica («Esa es F, la 3ª menor: el acorde sonaba mayor, con F#»); tocar la raíz solo la hace sonar.
  - **Por etapas:** rondas 1 a 4, G, A, D, C, E, Em y Am en su forma abierta; 5 a 7, los mismos en otra posición; 8 a 10, también
    F, B, Bm, Dm, F#m, C#m, Bb y F# (la mitad de las veces uno de los nuevos, en su forma de siempre).
  - **Otra posición, por instrumento:** en guitarra, con cejilla, la forma de E o de A de traste más bajo (G: 3 5 5 4 3 3; D:
    x 5 7 7 7 5); en teclado, invertido (la 3ª o la 5ª abajo); en bajo, la 5ª, la 8ª y la 3ª una octava más aguda, para que el
    color quede arriba. La forma abierta es la primera de `lo-chord-shapes` (chords-db), la misma de «Manos de acorde».
  - En el bajo suena el acorde de guitarra con la raíz en el bajo, como en el sitio, y después el arpegio del bajo.
  - Un solo botón para volver a oír (C88): la comparación suena sola al responder.
- **Metadatos y README** nuevos, con variantes de teclado y bajo (O30). Dependencias nuevas: `instruments`, `lo-chord-shapes`.
- **Sin publicar:** la rama acumula los arreglos de los diez juegos de Básico antes de un solo PR (C87).

## O43 · Lección 7 del Básico: «Manos de acorde» se arma en tu instrumento y con cejilla (2026-12-16)

Séptimo arreglo del recorrido Básico de C87. El usuario decidió de a una: tres tipos de pregunta mezclados y, por etapas, los
abiertos y al final F y Bm con cejilla (en la publicación `20261216-030649-f8ec`, F aparece en 41 temas y Bm en 40; el repo
público solo guarda nombres de acordes y conteos, nunca un tema).

- **`lo-chord-shapes` 0.2.0:** diez preguntas, sin séptimas ni las 12 raíces de antes. Las formas de guitarra son la primera de
  chords-db, la misma que muestra el sitio.
  - **Arma el acorde (4 de 10):** el nombre y el mástil vacío (trastes 0 a 4): se toca cada cuerda que suena en su traste, en
    cualquier orden; cada toque suena. Una cuerda que lleva × cierra la pregunta («La 6ª cuerda no se toca»), otro traste en una
    cuerda también; repetir un toque solo suena. Al revelar, se marcan las cuerdas que faltaban, con la cejilla en F y Bm. En la
    etapa 1 de la guitarra, el diagrama queda al lado del mástil. Teclado: sus tres teclas en cualquier orden y octava. Bajo: la
    raíz va marcada (la más grave que deje lugar a la 8ª) y se toca la 3ª, la 5ª y la 8ª; una nota del acorde en otra octava
    no cuenta como error y lo dice.
  - **¿Qué acorde es? (3 de 10):** el diagrama (en el teclado, las teclas; en el bajo, el arpegio con sus grados) y cuatro
    alternativas que siempre traen el mismo acorde en la otra calidad (E y Em) si es de la ruta. El mensaje de error dice
    «Era X» una sola vez y da sus notas.
  - **¿Qué nota suena aquí? (3 de 10):** la forma con un lugar marcado «?»; al responder se ven todas sus notas. Sin dos
    alternativas que suenen igual.
  - **Etapas:** rondas 1 a 4, G, C, D, Em y Am; 5 a 7, también A, E y Dm; 8 a 10, también F y Bm (la mitad de las veces uno de los
    nuevos).
- **`instruments` (sin cambio de versión):** `drawFretboard` y `drawInstrument` aceptan `barres` (una barra a lo ancho del
  mástil, con su estilo); `chord-core` pasa a 0.1.1 solo por la dependencia nueva.
- **Sin «rasgueado»** en el código, los metadatos ni el README.
- **Metadatos y README** nuevos, con variantes de teclado y bajo. Dependencias nuevas: `instruments`; `lo-kit` ^0.1.2.
- **Sin publicar:** la rama acumula los arreglos de Básico antes de un solo PR (C87).

## O44 · Lección 8 del Básico: «Acordes de quinta» se arma en tu instrumento (2026-12-16)

Octavo arreglo del recorrido Básico de C87. El usuario decidió de a una: tres tipos de pregunta con «Arma» y las 12 raíces desde
el inicio, sin etapas (Claude recomendaba abiertos primero). El análisis de Aprende anotó que el juego se resolvía contando notas
(2 notas = X5), que «¿qué desaparece?» siempre respondía la 3ª y que era siempre en teclado.

- **`lo-power-chords` 0.2.0:** diez preguntas, las doce raíces en todas.
  - **Arma el acorde (4 de 10):** el nombre y el instrumento vacío. Guitarra: se toca la raíz y la 5ª en su lugar (la raíz en la
    6ª o la 5ª cuerda, la 5ª en la cuerda de al lado dos trastes arriba; trastes 0 a 9); la raíz de arriba suena pero no cuenta; la
    misma nota en otro lugar avisa y no penaliza; una nota que no es del acorde cierra la pregunta. Teclado: las dos teclas en
    cualquier octava. Bajo: la raíz viene marcada y se toca su 5ª.
  - **¿Es X, Xm o X5? (3 de 10):** la forma (diagrama de guitarra, teclas o arpegio) y siempre las tres calidades de la misma raíz.
    Las formas mayor y menor son las de chords-db de «Manos de acorde» (dependencia de `lo-chord-shapes` ^0.2.0).
  - **¿Tiene 3ª? (3 de 10):** suena un acorde; «Sí, mayor», «Sí, menor» o «No, de quinta». Al responder se ve en el instrumento.
  - **Lo que se desvió del análisis:** no se muestran las notas sueltas como antes; la pregunta «qué nota desaparece» se cambió por
    la de oído.
- **Bajo:** con la raíz más aguda (Eb) la 8ª no cabe en el tramo y se omite.
- **Verificado:** 255 pruebas de la librería (11 nuevas del juego) y build del playground; partidas completas en Chromium (390 y
  1.280 px; playground y Aprende) y WebKit con perfil de iPhone 14, en los tres instrumentos y con dos semillas; C88 medido en
  móvil 390 × 664, pequeño 360 × 560 y laptop (0 de 10 sin caber; al principio fallaron 4 de 10 a 360 × 560 en guitarra por el
  texto de ayuda de «Arma» y se acortó); lugar más chico que se toca: 22 px en teclado en el móvil (20 px a 360 × 560), 24 en guitarra.
- **Pendiente (no comprobado):** oído, celular real y Firefox.
- **IDs:** O45 es la lección 9 (abajo).

## O45 · Lección 9 del Básico: «Disminuidos y aumentados» se mueve en tu instrumento (2026-12-16)

Noveno arreglo del recorrido Básico de C87. El usuario decidió de a una: la lección se queda en el Básico (que tiene que tener diez), tres
tipos de pregunta con «Mueve la 5ª» y etapas (disminuido contra menor, aumentado contra mayor y los cuatro mezclados). El juego anterior
solo contaba notas en un teclado.

- **`lo-dim-aug` 0.2.0:** diez preguntas, las doce raíces (sin dobles alteraciones) en todas las etapas (<0,4 de la partida: etapa 1; <0,7:
  etapa 2; después: etapa 3).
  - **Mueve la 5ª (4 de 10):** se ve el acorde menor o mayor armado en tu instrumento y se toca dónde queda la 5ª al bajarla (dim) o
    subirla (aug) medio tono; en guitarra y bajo vale cualquier lugar de esa nota del tramo, en el teclado cualquier octava. La 5ª sin
    mover, la raíz y la 3ª avisan sin penalizar; mover la 5ª al lado contrario o tocar otra nota cierra la pregunta y lo explica.
  - **¿Qué acorde es? (3 de 10):** la forma en el instrumento y los cuatro tipos de la misma raíz.
  - **¿Cuál suena? (3 de 10):** de oído; mayor, menor, disminuido o aumentado; al responder se ve en el instrumento.
- **Formas:** chords-db no trae dim ni aug, así que la guitarra usa una tríada móvil de tres cuerdas seguidas, calculada (la más cerca de
  la cejuela, abierta a cuatro trastes como mucho): el dim y el aug mueven un traste la 5ª de la forma del menor y del mayor. Pedido del
  usuario (los ejemplos graves no se distinguían bien): la mitad de las formas va en las tres cuerdas más agudas (si una raíz no cabe, usa las graves). Teclado:
  raíz entre C3 y B3. Bajo: arpegio raíz, 3ª y 5ª.
- **Verificado:** 261 pruebas de la librería (9 del juego, las doce raíces en los tres instrumentos) y build del playground; partidas completas
  en Chromium (390 y 1.280 px; playground y Aprende) y WebKit con perfil de iPhone 14, en los tres instrumentos y con dos semillas; C88 medido
  en móvil 390 × 664, pequeño 360 × 560 y laptop (al principio fallaron 6 de 10 a 360 × 560 en guitarra por el texto de «Mueve la 5ª» y se
  acortó); lugar más chico que se toca: 22 px en teclado en el móvil, 24 en guitarra.
- **Pendiente (no comprobado):** oído, celular real y Firefox.
- **IDs:** O46 es la lección 10 (abajo).

## O46 · Lección 10 del Básico: «Lee los compases» se toca en tu instrumento (2026-12-16; **reemplazada por O47**)

Décimo y último arreglo del recorrido Básico de C87. El usuario decidió de a una: preguntas más «Toca el compás» (en lugar de solo
preguntas o dejarla como estaba) y comprobarlo tocando cada acorde en su tiempo, sin cronómetro.

- **`lo-read-bars` 0.2.0:** diez preguntas.
  - **Lee la grilla (4 de 10):** las de siempre (tiempos de un acorde, orden, qué viene después, símbolos, × 2, clave de tiempo).
  - **Toca el compás (4 de 10):** una casilla de 2 a 4 partes que se toca parte por parte: la raíz de cada acorde en tu instrumento (cualquier
    octava en el teclado; en guitarra y bajo, cualquier lugar de esa nota del tramo) y los botones «Sigue sonando» y «Silencio» donde la
    casilla lo pide. La parte de turno se resalta; un error cierra la pregunta y dice qué iba en esa parte. Al terminar suena el compás
    entero. Etapas: 1) dos o tres partes, 2) cuatro partes con arcos y silencios, 3) todo, también 3/4.
  - **De oído (2 de 10):** la casilla que suena (la de siempre).
- **Distinto del plan:** se toca la **raíz** de cada acorde, no el acorde entero (armar varios acordes por casilla era demasiado largo), y las
  preguntas de leer la grilla no muestran la forma del acorde en el instrumento (solo las nuevas usan el instrumento).
- **C88:** al medir, «Toca el compás» no cabía a 360 × 560 en guitarra (64 px de sobra) y bajo; se acortó el tramo a los 5 primeros trastes y
  se compactaron las casillas en el modo ajustado; la explicación del orden de lectura también se acortó (sobraban 11 px).
- **Verificado:** 264 pruebas de la librería (las nuevas del juego) y build del playground; partidas completas en Chromium (390 y 1.280 px;
  playground y Aprende) y WebKit con perfil de iPhone 14, en los tres instrumentos y con dos semillas; C88 en móvil, pequeño y laptop (0 sin
  caber; lugar más chico que se toca: 20 px en teclado a 360 × 560, 22 en guitarra).
- **Pendiente (no comprobado):** oído, celular real y Firefox.
- **IDs:** O47 reemplaza la actividad de esta lección (abajo).

## O47 · Lección 10 del Básico: «Lee los compases» se dicta de oído, y reemplaza a O46 (2026-12-16)

El usuario, al revisar O46, encontró varios errores: en una pregunta de oído («un compás de 4/4 con G y uno con G y silencio») sonaban ambos
con G; «Toca el compás» pedía la raíz de acordes aunque la casilla hablara de «sigue» y «silencio» y no se entendía; y pidió replantear
la actividad para potenciar el oído, las divisiones y los símbolos. Decidido de a una: «Dicta el compás» como actividad central, por etapas.

- **Causa del fallo de oído:** el sampler apagaba cada nota con una rampa exponencial hasta el final de su duración; un acorde de 4 tiempos
  y uno de 2 tiempos más silencio sonaban casi igual. **`audio` 0.3.0:** opción `sustain` en `play` y `chord`: la nota se sostiene y se corta
  al final de su duración (el bajo del acorde también). Las dependencias de `audio` pasan a ^0.3.0.
- **`lo-read-bars` 0.3.0** (sin instrumento: el sonido es el del instrumento elegido, pero no hay que tocar nada):
  - **Dicta el compás (5 de 10):** suena un compás con el clic y un compás de cuenta, y se marca cada casilla (una por tiempo o por mitad)
    como golpe, sigue o silencio; «Comprobar» se activa con todo marcado; se puede repetir; al comprobar se ve el compás real y cada marca en
    verde o rojo, con el texto de qué era. Etapas: 1) dos mitades, 2) cuatro tiempos con arcos y silencios, 3) también 3/4.
  - **¿Qué casilla suena? (2 de 10):** las tres casillas tienen siempre distinta cantidad de golpes. Como el compás suena dos veces, la pregunta
    muestra el nombre de una sección con su × 2 («Estrofa × 2», «Intro × 2»…), como se ve en un tema real.
  - **Lee la grilla (3 de 10):** las de siempre; los símbolos suenan al responder (el arco mantiene el acorde del compás anterior).
  - Se quita «Toca el compás» (y con él `instruments` de sus dependencias).
- **Lección (S182):** «Escucha las divisiones» (uno, dos y cuatro golpes), «El arco y el silencio también se oyen» y «Dicta lo que oyes»; las
  grillas se conservan. Los botones de oír de la lección aceptan `rhythm` (clic + golpes sostenidos).
- **Verificado:** 266 pruebas de la librería (dictado y oído nuevos) y build; partidas en Chromium (390 y 1.280 px; playground y Aprende) y
  WebKit con perfil de iPhone 14, en los tres instrumentos y con dos semillas, comprobando que el resultado y las marcas rojas coinciden con
  la solución; que el envolvente sostenido llega al `AudioParam` (rampas de sostén en «Golpe y silencio»); C88 en móvil, pequeño y laptop.
- **Pendiente (no comprobado):** **oído**: que un silencio y un arco se distingan de verdad al oído en un celular real; celular real y Firefox.
- **Exporta el dibujo de compases (S183):** `lo-read-bars` exporta `barNode`, `restIcon` y `tieArc` para que Aprende dibuje compases en las lecciones.
- **IDs:** siguiente libre O48.

## O48 · Paquete `@saul-music/lo-figures` y marca de agua en todos los juegos (2026-12-16)

- **`lo-figures` 0.1.0 (CC BY 4.0):** el sistema de figuras de las diapositivas (teclado y mástil marcados, diagramas de acorde en los tres instrumentos, tablas, nombres, círculo de letras, compases con tiempos y «Oír», `stack`) sale del sitio a un paquete público. Dibuja; **no trae lecciones ni contenido** (las lecciones siguen en el sitio, con derechos reservados, C22). Expone `figureNode`, `FIGURE_TYPES`, `figureProblems` (valida la forma sin dibujar) y `flatFigures`. El enlace de «En un tema» lo da `ctx.hrefOf`; sin él no hay enlace. Clases `lo-fig*`.
- **Marca de agua en `lo-kit` 0.1.3:** `createShell` dibuja una franja fina pegada al borde inferior del marco, «© Acordia · CC BY 4.0 · uso pedagógico» (enlace a la licencia), siempre visible. Todo juego pasa por ese marco, así que la heredan los 26 paquetes. El relleno inferior del modo ajustado (C88) la descuenta. **Alcance honesto:** CC BY permite reutilizar con crédito; la marca informa y da el crédito, no impide copiar.
- **Verificado:** 280 pruebas; la medición de C88 con la marca da lo mismo que sin ella en las lecciones medidas (en 360 × 560 siguen sin caber «Eco en el mástil», «Escalera del acorde» y «Acordes de quinta», igual que antes de la marca). Sin comprobar: Firefox y celular real.

## O49 a O53 · Intermedio: se arma tocando y las figuras tocan cualquier acorde (2026-12-17)

Rama `feat/instruments-intermedio`, commits locales, sin push. Misma estrategia que el Básico (O37 a O48) aplicada al Intermedio (control C92).

- **O49 · `lo-barre-chords`:** las formas E y A suman 7 y m7 con cejilla; el juego pregunta nombre y traste para las cuatro calidades (solo guitarra).
- **O50 · `instruments`:** pieza común `buildNotesQuiz` («Arma el acorde tocando sus notas»): juzga por clase de nota (acierto, repetida, ajena, «el bajo va primero») y dibuja con `drawInstrument`. `lo-sevenths` mezcla 4 de cada 10 preguntas de armar con las de teoría.
- **O51 · `lo-maj7-sixths`:** igual, con maj7, 6 y m6.
- **O52 · `lo-figures`:** `chordMidis` e `isPlayable`: una figura de compases suena con cualquier acorde que `tonal` conozca (maj7, 6, con bajo, dim7, m7b5, sus…), no solo mayor, menor y 7. Suma la dependencia `tonal`.
- **O53 · `lo-slash-chords`:** «Arma el acorde con bajo»: el bajo se toca primero (`first`).
- **Verificado:** pruebas de cada paquete en verde; con las lecciones, fit C88 a 360 × 560 en 0/10 en las lecciones 2 a 10 de guitarra. **Pendiente (no comprobado):** versiones nuevas de paquete sin publicar; oído; celular real; Firefox; que la pregunta de armar aparezca en la medición de la lección 4.

## O54 · `lo-advanced`: los diez juegos del Avanzado en un solo paquete (2026-12-17)

Control C93. Un paquete `@saul-music/lo-advanced` con `mountLesson(n)` (un juego por lección) y diez metadatos en `metadata/N.json` (`id: lo-advanced-N`), en vez de diez paquetes casi vacíos: el sitio los registra con una función adaptadora.

- **Bancos:** `theory.js` (L3, L5, L6: «arma el acorde sin la 5ª», con raíz y notas guía en el bajo) y `banks2.js` (L1, L2, L4, L7, L8, L9, L10). Mismo contrato `arm` de `lo-sevenths` (`buildNotesQuiz`), sin cambios en los demás paquetes.
- **Ejemplos inventados**, ningún tema nombrado; notas en americana.
- **Verificado:** 13 pruebas (todos los tipos de pregunta, acordes y campo armónico); con la ruta en el sitio, partidas completas en Chromium (guitarra, teclado y bajo a 360 × 560) y WebKit (iPhone 14) con 0 de 10 sin caber en las diez lecciones y sin errores de página.
- **Pendiente (no comprobado):** oído, celular real, Firefox; el paquete nace **privado**: hay que hacerlo público en la web antes de que el site lo instale.

## O55 · `lo-tensions`: se arma sin la 5ª, que se puede omitir (2026-12-18)

Control C92 (cierra el juego pendiente de la lección 8 del Intermedio). Cuatro de cada diez preguntas son «Arma el acorde» en guitarra, teclado o bajo. Se piden la raíz, la 3ª, la 7ª y la tensión (en m(add11), raíz, 3ª y 11ª); la 5ª, y la 9ª en m11, se pueden omitir: tocarlas avisa y no cuenta como error (decisión del usuario, opción recomendada).

- `instruments` 0.1.4: `buildNotesQuiz` acepta `optional` (notas del acorde que no se piden); los demás juegos no cambian.
- **Verificado:** 307 pruebas y build; partidas en Chromium (360 × 560) y WebKit (iPhone 14) en los tres instrumentos, 61 preguntas de armar completadas. Una pregunta de teoría de 90 en Chromium (sin cambios en este PR) sobró 32 px a 360 × 560.
- **Pendiente (no comprobado):** oído, celular real, Firefox.

## O56 · Acordes de paso y sus: el juego sigue el peso de cada acorde (2026-12-19)

Segundo paso del plan de las lecciones 5 y 6 del Intermedio (C92 del control).

- **`lo-passing-chords` 0.2.0:** 7 de cada 10 preguntas son de dim7 o m7b5, los que más aparecen en los temas. Suma «¿En qué acorde descansa?» (ii–V–i de una tonalidad menor); la llegada suena solo al responder.
- **`lo-sus-add9` 0.2.0:** por etapas según la ronda: sus2 y sus4 (1–3), add9 (4–6) y todo mezclado con 7sus4 (7–10).
- **`chord-core` 0.1.1:** pasa `{ round, rounds }` a `makeQuestion` y admite `playAnswer`, un sonido distinto al responder.
- Siguen como cuestionarios (solo las lecciones 2, 3, 4 y 8 se arman tocando).

## O57 · Modo prueba: 10 preguntas fijas por receta, sin pistas (2026-12-22)

Parte de C95 del control (el juego-prueba de Aprende, que homologa cada lección de quien está en seguimiento).

- **`lo-kit` 0.1.5:** `mountChoiceQuiz` se rinde como **prueba** cuando quien lo aloja pone `data-lo-test` en el contenedor (como `data-lo-fit`). Saca las 10 preguntas de la
  **receta** de `metadata.test` (`recipe`: tipo → cantidad; `groups`: un nombre que reúne varios tipos), **sin repetir**; no suena la nota al mostrarla, ni hay botón de oír, bono, combo ni cronómetro;
  tras cada respuesta solo dice «Correcto.» o «Incorrecto.», sin revelar la alternativa correcta ni dónde estaba la nota; las explicaciones llegan al final, en el repaso. **7 de 10 aprueban**
  (`passMark`). No guarda récord ni estrellas y avisa con `lo:test-result` (`{ correct, rounds, pass, passed, answers }`), nunca con `lo:result`. Lógica pura en `test-mode.js`.
- **Cada pregunta lleva su `kind`** (el `type` de su generador): `kindOf` en los juegos con `toQuiz` propio y `kind: "arm"` en `buildNotesQuiz` (`instruments` 0.1.5). Los de `chord-core` y `lo-barre-chords` ya conservaban `type`.
- **Recetas en los 30 juegos** de las lecciones (`lo-advanced` en sus 10 `metadata/N.json`), con la proporción de tipos que ya tenía cada juego, y las etapas 4-3-3 donde las hay. En los tres juegos que se arman tocando
  (`lo-sevenths`, `lo-maj7-sixths`, `lo-slash-chords`) «armar» pesa 4 de 10, como en el juego. Un grupo en `lo-read-bars` (`read`: seis tipos de lectura).
- **`lo-advanced` 0.1.2:** la pregunta de oído de la lección 2 pedía siempre el V en 4 tonalidades; ahora pide la casa, el viaje o la tensión, en orden al azar y en las 7 tonalidades.
- **Pruebas:** `test/recipes.test.js` comprueba con los generadores reales que cada receta suma 10, que cada tipo sale y que una partida completa cabe sin repetir ni aflojar la receta (25 semillas por juego);
  `lo-kit/test/test-mode.test.js` cubre la lógica. **Verificado a mano:** partidas completas en Chromium y WebKit (`?prueba` en el playground) con «Do es C», «Eco en el mástil», «Séptimas» y «La tonalidad»: sin puntos,
  sin pistas, récord intacto y un solo `lo:test-result`. **Pendiente (no comprobado):** oído en un celular real, Firefox, y las partidas de los otros 26 juegos en navegador.

## O58 · Prueba de curso: 20 preguntas, 2 de cada lección (2026-12-23)

Parte de C101 del control. **Reemplaza el modo prueba por lección de O57**; las recetas de `metadata.test` siguen y ahora dicen qué tipos de pregunta evalúan cada lección (sus cantidades ya no se usan).

- **`lo-kit` 0.1.6 suma `mountCourseTest(contenedor, { title, lessons })`:** encadena los juegos de un curso en una sola partida. Cada juego se monta con su propio `mount`, así conserva su estilo, su
  instrumento y su sonido, y pone 2 preguntas; la partida compartida viaja en el contenedor (`COURSE`). **No cambia ningún otro paquete.** Aprueban 14 de 20 (`passMark`).
- **Las 2 preguntas son de tipos distintos** de la receta (salvo `lo-advanced` 4, que tiene uno solo), una de la mitad de la subida del juego y otra del final (`TEST_STAGES`), sin repetir.
- **Al responder** solo se dice si acertó; la figura tampoco revela la respuesta. Las explicaciones llegan al final. Sin puntos, racha, récord ni cronómetro.
- **Resultado:** aciertos por lección y las estrellas ganadas donde la persona no había jugado (`stars`: `null` si ya la jugó). Avisa con `lo:course-result`
  (`{ correct, rounds, pass, passed, lessons: { id: 0 a 2 } }`). Quien la aloja guarda; salir antes no guarda nada.
- **Error de O57 corregido:** el modo prueba quitaba el sonido a todas las preguntas, también a las que solo se responden escuchando («¿Mayor o menor?», «Dicta el compás»), que quedaban al azar.
  Ahora esos tipos (`LISTEN_KINDS`: `ear`, `ear-function`, `dictate`, `progression` y `third`) conservan su sonido y su botón para repetirlo; en los demás es una pista y se quita.
- **Se retiran** `data-lo-test`, `lo:test-result`, `TEST_ROUNDS` y `recipeTotal`. Aprende usa hoy ese modo con la versión 0.1.5 fija en su lock: **no debe subir a 0.1.6 sin el cambio del sitio** (entrega 2 de C101),
  porque su «prueba de la lección» se jugaría como partida normal.
- **Playground:** `#/prueba/basico`, `intermedio` y `avanzado`; `?jugadas=6` simula las lecciones ya jugadas.
- **Verificado:** las 30 lecciones con los generadores reales, en los tres instrumentos donde cambian; y pruebas completas de 20 preguntas en los tres cursos, en Chromium y WebKit, de 320 a 1.280 px.
- **Ya estaba así, no se tocó:** a 360 × 560 algunas preguntas de «Eco en el mástil» se desplazan (hasta 53 px), y «Lee los compases» se corta por la derecha en anchos de 360 px o menos.
- **Pendiente (no comprobado):** oído, celular real y Firefox.

## O59 · El diagrama de acorde no se veía en iPhone (2026-12-23)

Error grave hallado por el usuario en un iPhone (capturas de `BUGS/`, 2026-12-23): en «Manos de acorde» (pregunta «¿Qué acorde es?», «Mira el diagrama») el diagrama no aparecía y solo se veían las cuatro alternativas.

- **Causa:** en la pantalla completa de Aprende (`data-lo-fit`, C88) el diagrama quedaba dentro de un `flex` con `width: auto`, y un `svg` que trae solo `viewBox` (sin ancho ni alto) no recibe tamaño de WebKit en esa situación: medía **0 × 0 px**. Chromium y Firefox sí lo dibujan, y por eso no se vio antes. Afectaba a dos juegos: `lo-chord-shapes` (`.lo-cs__single .lo-cs__box`) y `lo-power-chords` (`.lo-pw__box svg`, la forma de la guitarra), solo con `data-lo-fit`; fuera de él (la partida suelta) las reglas son otras y se veían bien.
- **Arreglo (`lo-chord-shapes` 0.2.2, `lo-power-chords` 0.2.2):** ancho explícito (`width: 220px` y `190px`, con `max-width: 100%`) en vez de `auto`. El alto sale de la proporción del `viewBox` y `fitScreen` lo sigue limitando con `max-height`, así que las figuras se achican igual que antes. No cambia lógica, preguntas ni sonido.
- **Playground:** `?pantalla=1` monta cualquier juego a pantalla completa y de alto fijo, como lo aloja Aprende (antes solo la prueba de curso entraba en ese modo, y por eso las partidas sueltas del playground nunca ejercitaron `data-lo-fit`).
- **Verificado en WebKit (iPhone 13, 320 a 768 px de ancho):** con el CSS anterior el diagrama mide 0 × 0 en los dos juegos; con el arreglo mide 220 px de ancho y se achica según el alto. Recorrido de las tres pruebas de curso en los tres instrumentos a 375 × 667 y 390 × 844 (18 combinaciones), buscando cualquier figura de menos de 10 px: con el CSS anterior marca los dos fallos; con el arreglo, ninguno. En las 18 se vieron 19 o 20 de las 20 pantallas; en 5 el recorrido se detuvo en «Dicta el compás», que su script no sabe responder. 556 pruebas.
- **Aprende debe subir** a `lo-chord-shapes` y `lo-power-chords` 0.2.2 (el sitio las pide con `^0.2.1`): sin ese cambio en su lock, el arreglo no llega a producción.
- **Pendiente (no comprobado):** un iPhone real con la versión desplegada, y el diagrama de ayuda de «Arma el acorde» (etapa 1) y el de las opciones de «¿Cuál es el acorde?» en un iPhone real.
- **Lección:** «partidas en Chromium y WebKit» (O43, O44) no probaban la pantalla completa; el motor y el modo de alojamiento cuentan por separado.

## O60 · «Arma el acorde» juzga la nota, no el lugar, y la ayuda es un botón «Pista» (2026-12-24)

Pedido del usuario (2026-12-24): algunos juegos daban demasiada ayuda («Arma el acorde» a veces ya mostraba el diagrama) y en «Arma el acorde» se esperaba una figura exacta, no solo las notas (G como `3 2 0 0 0 3` y como `3 2 0 0 3 3` deben valer las dos).

- **Se juzga la nota (clase de altura), no la cuerda ni el traste.** En guitarra, `lo-chord-shapes` da por buena cualquier nota del acorde en cualquier lugar del mástil y termina cuando suenan todas las del acorde; una nota que no es del acorde cierra la pregunta (como antes). Otro traste en una cuerda ya tocada reemplaza a la anterior (una cuerda suena una sola nota). Ya no existe el veredicto «cuerda muda». `lo-power-chords` hace lo mismo con la raíz y la 5ª (repetir una nota ya tocada avisa sin penalizar). Teclado y bajo no cambian.
- **Sin pista de entrada.** El diagrama de «Arma el acorde» ya no aparece en la etapa 1 (`buildQuestion` no trae `hint`). La ayuda es un botón «Pista», a pedido: dice qué notas lleva el acorde y, en guitarra, muestra el diagrama de una forma habitual; lo mismo en «Acordes de quinta». Sin pista, el texto no revela nada («Cada nota que toques suena y queda marcada»).
- **Auditoría de los demás juegos:** los `hint` restantes son marcas visuales de la pregunta (la nota por la que se pregunta), no ayudas. `buildNotesQuiz` (séptimas, maj7, slash, tensiones, avanzado) solo dice cuántas notas son o, en los slash, el bajo, que es parte de la pregunta; ya juzgaba por nota. Sin cambios.
- **Versiones:** `lo-chord-shapes` y `lo-power-chords` 0.2.3 (no 0.3.0: otros cinco paquetes los piden con `^0.2.0`, que un 0.3.0 dejaría con dos copias). Aprende debe pedirlos con `^0.2.3` en el site.
- **Verificado:** 559 pruebas; en el playground (`?pantalla=1`, iPhone 13) en Chromium y WebKit: sin diagrama al entrar, forma alternativa de C que se da por armada, nota ajena que cierra con aviso, «Pista» que muestra el diagrama; teclado, bajo y «Acordes de quinta» (entrada y «Pista») en Chromium. **«Acordes de quinta» tocado de punta a punta (2026-12-24, Chromium y WebKit, playground a 390 px):** guitarra (raíz y 5ª en cualquier orden y en otra cuerda, nota ajena que cierra), bajo (la 5ª en otra cuerda arma; la 5ª más grave avisa «en otro lugar»; la 8ª suena y no hace falta) y teclado (la raíz repetida en otra octava no suma; la 5ª en otra octava arma). **Falta:** un iPhone real.
