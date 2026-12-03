/* Datos del relieve de España: sistemas montañosos, submesetas, depresiones
 * y picos.
 *
 * Aquí están TODOS los nombres del tema "Relieve". Para corregir una
 * ortografía o ajustar la lista, edita solo este fichero.
 *
 * - Misma forma que ELEMENTS (data/spain.js), que no cambia.
 * - kind: "sistema" | "submeseta" | "depresion" | "pico".
 * - levels: "relieve" | "pico". Sistemas, submesetas y depresiones se
 *   preguntan juntos (un único conjunto de 15); no hay selector de nivel.
 * - Los picos son de tipo "point" y su parentId es el sistema en el que están
 *   (el Teide, null).
 * - svgId es el id del elemento en el SVG #map-relieve de index.html.
 */

function reliefItem(id, type, kind, levels, parentId, name) {
  return {
    id: id,
    type: type,
    kind: kind,
    levels: levels,
    parentId: parentId,
    svgId: id,
    names: [{ lang: "es", text: name }]
  };
}

function sistema(id, name) {
  return reliefItem(id, "zone", "sistema", ["relieve"], null, name);
}

function llanura(id, kind, name) {
  return reliefItem(id, "zone", kind, ["relieve"], null, name);
}

function pico(id, parentId, name) {
  return reliefItem(id, "point", "pico", ["pico"], parentId, name);
}

const RELIEF = [
  /* ---------- Sistemas montañosos (11) ---------- */
  sistema("sist-pirineos", "Pirineos"),
  sistema("sist-cantabrica", "Cordillera Cantábrica"),
  sistema("sist-macizo-galaico", "Macizo Galaico"),
  sistema("sist-montes-de-leon", "Montes de León"),
  sistema("sist-montes-vascos", "Montes Vascos"),
  sistema("sist-iberico", "Sistema Ibérico"),
  sistema("sist-central", "Sistema Central"),
  sistema("sist-montes-de-toledo", "Montes de Toledo"),
  sistema("sist-sierra-morena", "Sierra Morena"),
  sistema("sist-beticos", "Sistemas Béticos"),
  sistema("sist-costero-catalana", "Cordillera Costero-Catalana"),

  /* ---------- Submesetas (2) ---------- */
  llanura("sub-norte", "submeseta", "Submeseta Norte"),
  llanura("sub-sur", "submeseta", "Submeseta Sur"),

  /* ---------- Depresiones (2) ---------- */
  llanura("dep-ebro", "depresion", "Depresión del Ebro"),
  llanura("dep-guadalquivir", "depresion", "Depresión del Guadalquivir"),

  /* ---------- Picos (7, opcionales) ---------- */
  pico("pico-teide", null, "Teide"),
  pico("pico-mulhacen", "sist-beticos", "Mulhacén"),
  pico("pico-aneto", "sist-pirineos", "Aneto"),
  pico("pico-torre-cerredo", "sist-cantabrica", "Torre Cerredo"),
  pico("pico-almanzor", "sist-central", "Almanzor"),
  pico("pico-moncayo", "sist-iberico", "Moncayo"),
  pico("pico-penalara", "sist-central", "Peñalara")
];
