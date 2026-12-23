// Playground: banco de OA. La galería lista cada objeto desde sus metadatos y lo monta en #/<id>.
// Instrumento (O30): un selector Guitarra | Teclado | Bajo arriba del mapa; se recuerda en el dispositivo y también llega por
// `?instrumento=` (así lo enlaza Aprende). Cada juego recibe el instrumento y su sonido, y muestra sus textos para él.
import "@saul-music/theme/acordia.css";
import "@saul-music/theme/base.css";
import "@saul-music/lo-kit/kit.css";
import "@saul-music/instruments/style.css";
import "./playground.css";
import { createInstrumentSound, currentAudioContext, createSfx, installGestureUnlock, resumeAudio } from "@saul-music/audio";
import { forInstrument, gameInstrument, INSTRUMENT_IDS, INSTRUMENT_LABEL, INSTRUMENT_SLUG, instrumentId, instrumentOf, levelOf, loadBest, minutesOf, mountCourseTest, richText, starIcon } from "@saul-music/lo-kit";

import * as americanNotation from "@saul-music/lo-american-notation";
import americanNotationMeta from "@saul-music/lo-american-notation/metadata.json";
import americanNotationCover from "@saul-music/lo-american-notation/cover.svg";
import "@saul-music/lo-american-notation/style.css";
import * as intervals from "@saul-music/lo-intervals";
import intervalsMeta from "@saul-music/lo-intervals/metadata.json";
import intervalsCover from "@saul-music/lo-intervals/cover.svg";
import "@saul-music/lo-intervals/style.css";
import * as enharmonic from "@saul-music/lo-enharmonic-spelling";
import enharmonicMeta from "@saul-music/lo-enharmonic-spelling/metadata.json";
import enharmonicCover from "@saul-music/lo-enharmonic-spelling/cover.svg";
import "@saul-music/lo-enharmonic-spelling/style.css";
import * as fretboardNotes from "@saul-music/lo-fretboard-notes";
import fretboardNotesMeta from "@saul-music/lo-fretboard-notes/metadata.json";
import fretboardNotesCover from "@saul-music/lo-fretboard-notes/cover.svg";
import fretboardNotesKeyboardCover from "@saul-music/lo-fretboard-notes/cover-keyboard.svg";
import fretboardNotesBassCover from "@saul-music/lo-fretboard-notes/cover-bass.svg";
import "@saul-music/lo-fretboard-notes/style.css";
import * as arpeggios from "@saul-music/lo-arpeggios";
import arpeggiosMeta from "@saul-music/lo-arpeggios/metadata.json";
import arpeggiosCover from "@saul-music/lo-arpeggios/cover.svg";
import "@saul-music/lo-arpeggios/style.css";
import * as majorMinorEar from "@saul-music/lo-major-minor-ear";
import majorMinorEarMeta from "@saul-music/lo-major-minor-ear/metadata.json";
import majorMinorEarCover from "@saul-music/lo-major-minor-ear/cover.svg";
import "@saul-music/lo-major-minor-ear/style.css";
import * as chordShapes from "@saul-music/lo-chord-shapes";
import chordShapesMeta from "@saul-music/lo-chord-shapes/metadata.json";
import chordShapesCover from "@saul-music/lo-chord-shapes/cover.svg";
import chordShapesKeyboardCover from "@saul-music/lo-chord-shapes/cover-keyboard.svg";
import chordShapesBassCover from "@saul-music/lo-chord-shapes/cover-bass.svg";
import "@saul-music/lo-chord-shapes/style.css";
import * as powerChords from "@saul-music/lo-power-chords";
import powerChordsMeta from "@saul-music/lo-power-chords/metadata.json";
import powerChordsCover from "@saul-music/lo-power-chords/cover.svg";
import "@saul-music/lo-power-chords/style.css";
import * as dimAug from "@saul-music/lo-dim-aug";
import dimAugMeta from "@saul-music/lo-dim-aug/metadata.json";
import dimAugCover from "@saul-music/lo-dim-aug/cover.svg";
import "@saul-music/lo-dim-aug/style.css";
import * as readBars from "@saul-music/lo-read-bars";
import readBarsMeta from "@saul-music/lo-read-bars/metadata.json";
import readBarsCover from "@saul-music/lo-read-bars/cover.svg";
import "@saul-music/lo-read-bars/style.css";
import * as strumRhythm from "@saul-music/lo-strum-rhythm";
import strumRhythmMeta from "@saul-music/lo-strum-rhythm/metadata.json";
import strumRhythmCover from "@saul-music/lo-strum-rhythm/cover.svg";
import "@saul-music/lo-strum-rhythm/style.css";

import * as barreChords from "@saul-music/lo-barre-chords";
import barreChordsMeta from "@saul-music/lo-barre-chords/metadata.json";
import barreChordsCover from "@saul-music/lo-barre-chords/cover.svg";
import barreChordsKeyboardCover from "@saul-music/lo-barre-chords/cover-keyboard.svg";
import barreChordsBassCover from "@saul-music/lo-barre-chords/cover-bass.svg";
import * as sevenths from "@saul-music/lo-sevenths";
import seventhsMeta from "@saul-music/lo-sevenths/metadata.json";
import seventhsCover from "@saul-music/lo-sevenths/cover.svg";
import * as maj7Sixths from "@saul-music/lo-maj7-sixths";
import maj7SixthsMeta from "@saul-music/lo-maj7-sixths/metadata.json";
import maj7SixthsCover from "@saul-music/lo-maj7-sixths/cover.svg";
import * as slashChords from "@saul-music/lo-slash-chords";
import slashChordsMeta from "@saul-music/lo-slash-chords/metadata.json";
import slashChordsCover from "@saul-music/lo-slash-chords/cover.svg";
import * as passingChords from "@saul-music/lo-passing-chords";
import passingChordsMeta from "@saul-music/lo-passing-chords/metadata.json";
import passingChordsCover from "@saul-music/lo-passing-chords/cover.svg";
import * as susAdd9 from "@saul-music/lo-sus-add9";
import susAdd9Meta from "@saul-music/lo-sus-add9/metadata.json";
import susAdd9Cover from "@saul-music/lo-sus-add9/cover.svg";
import * as ninths from "@saul-music/lo-ninths";
import ninthsMeta from "@saul-music/lo-ninths/metadata.json";
import ninthsCover from "@saul-music/lo-ninths/cover.svg";
import * as tensions from "@saul-music/lo-tensions";
import tensionsMeta from "@saul-music/lo-tensions/metadata.json";
import tensionsCover from "@saul-music/lo-tensions/cover.svg";
import * as tonality from "@saul-music/lo-tonality";
import tonalityMeta from "@saul-music/lo-tonality/metadata.json";
import tonalityCover from "@saul-music/lo-tonality/cover.svg";
import * as studySong from "@saul-music/lo-study-song";
import studySongMeta from "@saul-music/lo-study-song/metadata.json";
import studySongCover from "@saul-music/lo-study-song/cover.svg";
import * as advanced from "@saul-music/lo-advanced";
const advancedMeta = import.meta.glob("../../../packages/lo-advanced/metadata/*.json", { eager: true, import: "default" });

// Registro explícito, en el orden del recorrido. Los prerrequisitos (LOM relation «requires») marcan ese orden.
const OBJECTS = [
  { module: americanNotation, metadata: americanNotationMeta, cover: americanNotationCover },
  { module: intervals, metadata: intervalsMeta, cover: intervalsCover },
  { module: enharmonic, metadata: enharmonicMeta, cover: enharmonicCover },
  { module: fretboardNotes, metadata: fretboardNotesMeta, cover: fretboardNotesCover, covers: { keyboard: fretboardNotesKeyboardCover, bass: fretboardNotesBassCover } },
  { module: arpeggios, metadata: arpeggiosMeta, cover: arpeggiosCover },
  { module: majorMinorEar, metadata: majorMinorEarMeta, cover: majorMinorEarCover },
  { module: chordShapes, metadata: chordShapesMeta, cover: chordShapesCover, covers: { keyboard: chordShapesKeyboardCover, bass: chordShapesBassCover } },
  { module: powerChords, metadata: powerChordsMeta, cover: powerChordsCover },
  { module: dimAug, metadata: dimAugMeta, cover: dimAugCover },
  { module: readBars, metadata: readBarsMeta, cover: readBarsCover },
  { module: strumRhythm, metadata: strumRhythmMeta, cover: strumRhythmCover },
  { module: barreChords, metadata: barreChordsMeta, cover: barreChordsCover, covers: { keyboard: barreChordsKeyboardCover, bass: barreChordsBassCover } },
  { module: sevenths, metadata: seventhsMeta, cover: seventhsCover },
  { module: maj7Sixths, metadata: maj7SixthsMeta, cover: maj7SixthsCover },
  { module: slashChords, metadata: slashChordsMeta, cover: slashChordsCover },
  { module: passingChords, metadata: passingChordsMeta, cover: passingChordsCover },
  { module: susAdd9, metadata: susAdd9Meta, cover: susAdd9Cover },
  { module: ninths, metadata: ninthsMeta, cover: ninthsCover },
  { module: tensions, metadata: tensionsMeta, cover: tensionsCover },
  { module: tonality, metadata: tonalityMeta, cover: tonalityCover },
  { module: studySong, metadata: studySongMeta, cover: studySongCover },
];

// Los cursos de Aprende, para rendir su prueba de curso (O58) en `#/prueba/<curso>`. `?jugadas=6` simula las lecciones ya jugadas.
const lesson = ({ module, metadata }) => ({ mount: module.mount, metadata });
const COURSES = {
  basico: { title: "Básico", lessons: OBJECTS.slice(0, 10).map(lesson) },
  intermedio: { title: "Intermedio", lessons: OBJECTS.slice(11).map(lesson) },
  avanzado: {
    title: "Avanzado",
    lessons: Array.from({ length: 10 }, (_, i) => ({ mount: advanced.mountLesson(i + 1), metadata: advancedMeta[`../../../packages/lo-advanced/metadata/${i + 1}.json`] })),
  },
};

const INSTRUMENT_KEY = "pg-instrumento";
/** El instrumento: el de la dirección (`?instrumento=teclado`) si viene, si no el guardado, si no la guitarra. */
function startInstrument() {
  const param = new URLSearchParams(location.search).get("instrumento");
  if (param) return instrumentId(param);
  try {
    const stored = localStorage.getItem(INSTRUMENT_KEY);
    return INSTRUMENT_IDS.includes(stored) ? stored : "guitar";
  } catch { return "guitar"; }
}
let instrument = startInstrument();
// Un sonido por instrumento, creado al usarlo: cada persona baja solo las muestras del suyo.
const sounds = {};
const soundOf = (id) => (sounds[id] ??= createInstrumentSound(id, { baseUrl: `${import.meta.env.BASE_URL}samples` }));
const metaOf = (m) => forInstrument(m, instrument);
const coverOf = (o) => o.covers?.[instrument] ?? o.cover;

function setInstrument(id) {
  instrument = id;
  try { localStorage.setItem(INSTRUMENT_KEY, id); } catch { /* sin almacenamiento */ }
  const url = new URL(location.href);
  url.searchParams.set("instrumento", INSTRUMENT_SLUG[id]);
  history.replaceState(null, "", url);
  route();
}
const sfx = createSfx();
// iPhone: cada toque reanuda el audio y lo declara «reproducción» (si no, el interruptor de silencio lo calla).
installGestureUnlock(document);

/** Diagnóstico de audio: agrega ?debug=audio a la dirección para ver el estado y probar el sonido. */
function audioDebugPanel() {
  if (!new URLSearchParams(location.search).has("debug")) return;
  const box = h("aside", "pg-debug");
  const info = h("pre", "pg-debug__info");
  const paint = () => {
    const c = currentAudioContext();
    const session = navigator.audioSession ? navigator.audioSession.type : "no disponible";
    info.textContent = [
      `contexto: ${c ? c.state : "sin crear"}`,
      `sesión de audio: ${session}`,
      `frecuencia: ${c ? c.sampleRate : "-"} Hz`,
      `efectos: ${sfx.muted ? "silenciados" : "activos"}`,
    ].join("\n");
  };
  const btn = (label, fn) => {
    const b = h("button", "lo-btn lo-btn--ghost lo-btn--sm", label);
    b.addEventListener("click", () => { resumeAudio(); fn(); setTimeout(paint, 300); });
    return b;
  };
  box.append(h("b", "", "Diagnóstico de audio"), info,
    btn("Pitido", () => soundOf(instrument).click({ accent: true, gain: 0.5 })),
    btn("Instrumento (A)", () => soundOf(instrument).play(57)),
    btn("Efecto", () => { sfx.unlock(); sfx.correct(2); }));
  document.body.append(box);
  paint();
  setInterval(paint, 1000);
}
audioDebugPanel();

const app = document.getElementById("app");
let unmount = null;

/** Crea un elemento; el texto pasa por richText para escribir las notas en tipografía musical. */
function h(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.append(...richText(text));
  return n;
}

/** El siguiente nivel recomendado: el primero sin jugar cuyos prerrequisitos ya se jugaron. */
function recommended(bests) {
  return OBJECTS.findIndex(({ metadata: m }, i) => {
    if (bests[i].plays > 0) return false;
    return (m.relation ?? []).filter((r) => r.kind === "requires").every((r) => {
      const j = OBJECTS.findIndex((o) => o.metadata.id === r.resource.identifier);
      return j < 0 || bests[j].plays > 0;
    });
  });
}

function level(o, i, best, isNext) {
  const m = metaOf(o.metadata);
  const cover = coverOf(o);
  const li = h("li", `pg-level ${i % 2 ? "is-right" : "is-left"}${best.plays ? " is-played" : ""}${isNext ? " is-next" : ""}`);
  li.style.setProperty("--i", i);
  const href = `#/${m.id}`;

  const node = h("a", "pg-level__node");
  node.href = href;
  node.tabIndex = -1;
  node.setAttribute("aria-hidden", "true");
  const img = h("img");
  img.src = cover;
  img.alt = "";
  img.loading = "lazy";
  const disc = h("span", "pg-level__disc");
  disc.append(img);
  node.append(disc, h("span", "pg-level__num", String(i + 1)));

  const card = h("a", "pg-level__card");
  card.href = href;
  const stars = h("span", "pg-level__stars");
  stars.setAttribute("aria-label", `${best.stars} de 3 estrellas`);
  stars.append(...[0, 1, 2].map((k) => starIcon(k < best.stars)));
  const meta = h("p", "pg-level__meta");
  meta.append(stars, h("span", "", best.plays ? `Récord ${best.points.toLocaleString("es-CL")}` : "Sin jugar"));
  const chips = h("ul", "pg-level__chips");
  for (const t of [instrumentOf(m.educational.instrument), `⏱ ${minutesOf(m.educational.typicalLearningTime)}`, levelOf(m.educational.difficulty)]) chips.append(h("li", "", t));
  card.append(h("p", "pg-level__kicker", m.general.subtitle ?? ""), h("h2", "", m.general.title), h("p", "pg-level__desc", m.general.description), meta, chips);
  for (const r of (m.relation ?? []).filter((x) => x.kind === "requires")) {
    const req = OBJECTS.find((o) => o.metadata.id === r.resource.identifier);
    card.append(h("p", "pg-requires", `Antes: ${req ? metaOf(req.metadata).general.title : r.resource.description.split(":")[0]}`));
  }
  if (isNext) card.append(h("span", "pg-level__badge", best.plays ? "" : "¡Juega aquí!"));
  li.append(card, node, h("span", "pg-level__spacer"));
  return li;
}

/** Guitarra | Teclado | Bajo: los juegos del mástil y de los acordes se adaptan al instrumento. */
function picker() {
  const box = h("div", "pg-instrument");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Instrumento");
  box.append(h("span", "", "Instrumento"));
  for (const id of INSTRUMENT_IDS) {
    const b = h("button", "", INSTRUMENT_LABEL[id]);
    b.type = "button";
    b.dataset.instrument = id;
    b.setAttribute("aria-pressed", String(id === instrument));
    b.addEventListener("click", () => setInstrument(id));
    box.append(b);
  }
  return box;
}

/** Enlaces a la prueba de cada curso. */
function tests() {
  const box = h("p", "pg-tests", "Prueba de curso: ");
  for (const [id, { title }] of Object.entries(COURSES)) {
    const a = h("a", "", title);
    a.href = `#/prueba/${id}`;
    box.append(a, " ");
  }
  return box;
}

function gallery() {
  const bests = OBJECTS.map((o) => loadBest(o.metadata.id));
  const totalStars = bests.reduce((a, b) => a + b.stars, 0);
  const totalPoints = bests.reduce((a, b) => a + b.points, 0);
  const next = recommended(bests);
  const head = h("header", "pg-hero");
  const score = h("div", "pg-hero__score");
  const starsBox = h("span", "pg-hero__stars");
  starsBox.append(starIcon(true), h("b", "", `${totalStars}/${OBJECTS.length * 3}`));
  score.append(starsBox, h("span", "", `${totalPoints.toLocaleString("es-CL")} puntos`));
  head.append(
    h("p", "pg-kicker", "Playground · Objetos de aprendizaje"),
    h("h1", "", "Mapa de niveles"),
    h("p", "pg-lead", `${OBJECTS.length} juegos cortos para aprender música, cada uno con una misión. Síguelos en orden: cada nivel prepara el siguiente.`),
    picker(),
    score,
    tests());
  const map = h("ol", "pg-map");
  map.append(...OBJECTS.map((o, i) => level(o, i, bests[i], i === next)));
  app.replaceChildren(head, map);
}

/** La prueba de un curso, como la aloja Aprende: a pantalla completa y con su ✕. */
function courseTest({ title, lessons }) {
  const host = h("div", "pg-full");
  host.setAttribute("data-lo-fit", "");
  host.setAttribute("data-lo-exit", "Volver");
  host.addEventListener("lo:exit", () => { location.hash = "#/"; });
  app.replaceChildren(host);
  const played = Number(new URLSearchParams(location.search).get("jugadas") ?? 0);
  unmount = mountCourseTest(host, {
    title,
    lessons: lessons.map(({ mount, metadata }, i) => {
      const playing = gameInstrument(metadata, instrument);
      return { id: metadata.id, title: forInstrument(metadata, playing).general.title, mount, stars: i < played ? null : 0, ctx: { sampler: soundOf(playing), sfx, metadata, instrument: playing } };
    }),
  });
}

function route() {
  unmount?.();
  unmount = null;
  const id = location.hash.replace(/^#\/?/, "");
  const idx = OBJECTS.findIndex((o) => o.metadata.id === id);
  scrollTo(0, 0);
  const course = COURSES[id.replace(/^prueba\//, "")];
  if (course) return courseTest(course);
  if (idx < 0) return gallery();
  const found = OBJECTS[idx];
  const after = OBJECTS[idx + 1];
  const back = h("a", "pg-back", "← Mapa de niveles");
  back.href = "#/";
  // `?pantalla=1`: el juego a pantalla completa y de alto fijo, como lo aloja Aprende (el modo `data-lo-fit` del kit).
  const full = new URLSearchParams(location.search).has("pantalla");
  const host = full ? h("div", "pg-full") : h("div");
  if (full) {
    host.setAttribute("data-lo-fit", "");
    host.setAttribute("data-lo-exit", "Volver");
    host.addEventListener("lo:exit", () => { location.hash = "#/"; });
  }
  app.replaceChildren(back, host);
  const playing = gameInstrument(found.metadata, instrument);
  unmount = found.module.mount(host, {
    sampler: soundOf(playing),
    sfx,
    metadata: found.metadata,
    cover: coverOf(found),
    instrument: playing,
    next: after ? { title: metaOf(after.metadata).general.title, go: () => { location.hash = `#/${after.metadata.id}`; } } : null,
  });
}

const themeBtn = document.querySelector(".pg-theme");
themeBtn.addEventListener("click", () => {
  const html = document.documentElement;
  const dark = html.dataset.theme !== "light";
  html.dataset.theme = dark ? "light" : "dark";
  themeBtn.textContent = dark ? "Noche" : "Marfil";
});

addEventListener("hashchange", route);
route();
