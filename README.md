# saul-music-learning-objects

Monorepo de **objetos de aprendizaje (OA)** musicales de Acordia y su playground local.

Esta es la **librería pública** de juegos: sus paquetes `@saul-music/*` se publican en GitHub Packages y cada quien elige
qué hacer con ellos. Acordia los consume en **Acordia Aprende**, una app privada que sirve `acordia.io/aprende/` desde el repo
del sitio (O32). El playground no se publica: es una herramienta de desarrollo para probar cada juego en guitarra, teclado
o bajo (O31).

Un OA es una pieza autocontenida y reutilizable, con propósito educativo: un objetivo, un contenido breve, una
actividad y su evaluación, más sus metadatos (subconjunto de IEEE LOM) para catalogarlo y ordenarlo.

## Recorrido

| Paso | Juego | Qué enseña | Antes |
|---|---|---|---|
| 1 | [Do es C](packages/lo-american-notation/README.md) | Clave americana y nombres latinos | — |
| 2 | [Ladrillos de la armonía](packages/lo-intervals/README.md) | Medio tono, tono e intervalos, en tu instrumento y de oído | Do es C |
| 3 | [Enarmonía: mismo sonido, otro nombre](packages/lo-enharmonic-spelling/README.md) | Los dos nombres de cada tecla negra | Ladrillos de la armonía |
| 4 | [Eco en el mástil](packages/lo-fretboard-notes/README.md) | La misma nota en otra cuerda | Enarmonía |
| 5 | [Escalera del acorde](packages/lo-arpeggios/README.md) | Arpegios: 1ª, 3ª, 5ª y 8ª | Ladrillos de la armonía |
| 6 | [Luz y sombra](packages/lo-major-minor-ear/README.md) | Acordes mayores y menores de oído | Escalera del acorde |
| 7 | [Manos de acorde](packages/lo-chord-shapes/README.md) | Formas de acordes en la guitarra | Escalera del acorde |
| 8 | [Pulso](packages/lo-strum-rhythm/README.md) | Figuras del rasgueo y la regla del compás | Manos de acorde |

## Paquetes

- `packages/lo-*`: un OA por paquete (metadatos, lógica, vista, portada y README).
- `packages/lo-kit`: el juego común a los OA (pantalla de título, cuenta regresiva, marcador con puntos y racha,
  fichas de respuesta, efectos de acierto y error, resultados con estrellas y récord, teclado de piano y
  tipografía musical).
- `packages/theme`: colores y tipografía de Acordia (copiados de `acordia_render`) y botones base.
- `packages/audio`: sampler sobre Web Audio con las muestras de guitarra de nailon, piano y bajo eléctrico (FluidR3_GM,
  CC BY 3.0; un sonido por instrumento, O30) y
  efectos de sonido sintetizados.
- `packages/instruments`: el instrumento dibujado y tocable (O35): el mástil de guitarra o bajo con un tramo de trastes,
  el teclado y la figura de una diapositiva para explorar las notas o pedir una («Escúchala» en Aprende). «Eco en el mástil» dibuja con él.
- `apps/playground`: la galería (Vite) para desarrollo local, con el selector de instrumento; no se publica (O31).

## Usar los paquetes

Se publican en GitHub Packages (gratis para paquetes públicos; el registro de GitHub pide un token con `read:packages` aunque
sean públicos). En el proyecto que los consume:

```ini
# .npmrc
@saul-music:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Cada versión publicada es inmutable: para cambiar un paquete se sube su `version` y el pipeline publica solo las que faltan
(`scripts/publish-packages.mjs`).

Un paquete **nuevo nace privado** y GitHub no permite cambiarlo por API: se pasa a público en la web (*Package settings → Danger Zone →
Change visibility*), una vez por paquete. Tras publicar, `scripts/check-visibility.mjs` hace fallar el pipeline con el enlace directo
si alguno sigue privado, porque el site no podría instalarlo.

## Desarrollo

```sh
npm install --userconfig=/dev/null   # solo npm público (.npmrc del repo); comprobar: grep -c artifactory package-lock.json → 0
npm test                             # Vitest
npm run dev                          # playground en local
npm run build                        # apps/playground/dist (base relativa; el pipeline lo compila solo como comprobación)
```

## Licencia

**CC BY 4.0**, © 2026 Acordia (SAÚL música). La app Aprende y sus lecciones ya no están en este repo (O32). Puedes copiar, adaptar y usar estos juegos con cualquier fin,
**siempre que des crédito**. Crédito sugerido: «Nombre del juego», de Acordia (SAÚL música),
https://github.com/saul-music/saul-music-learning-objects, CC BY 4.0. Las muestras de guitarra (CC BY 3.0), las
dependencias y las fuentes conservan sus licencias: ver `NOTICE.md`, `LICENSE` y `THIRD_PARTY_NOTICES.md`.

Reglas del repo: `CLAUDE.md`. Estado: `docs/status.md`. Decisiones: `docs/decisions.md`. Avisos de terceros:
`THIRD_PARTY_NOTICES.md`.
