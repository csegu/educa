/* Datos de los ríos de España y sus vertientes.
 *
 * Aquí están TODOS los nombres del tema "Ríos". Para corregir una ortografía
 * o ajustar la lista, edita solo este fichero (la lista es provisional hasta
 * saber qué ríos estudian).
 *
 * - Misma forma que ELEMENTS (data/spain.js) y RELIEF (data/relief.js), que no
 *   cambian.
 * - type: "line" (primer uso del tipo). kind: "rio". levels: ["rio"].
 * - vertiente: id de una entrada de VERTIENTES. No es un elemento propio.
 * - svgId es el id del elemento en el SVG #map-rios de index.html.
 */

const VERTIENTES = [
  { id: "atlantica",    label: "Vertiente atlántica" },
  { id: "mediterranea", label: "Vertiente mediterránea" }
];

function rio(id, vertiente, name) {
  return {
    id: id,
    type: "line",
    kind: "rio",
    levels: ["rio"],
    parentId: null,
    svgId: id,
    vertiente: vertiente,
    names: [{ lang: "es", text: name }]
  };
}

const RIVERS = [
  // Vertiente atlántica (5)
  rio("rio-mino",         "atlantica",    "Miño"),
  rio("rio-duero",        "atlantica",    "Duero"),
  rio("rio-tajo",         "atlantica",    "Tajo"),
  rio("rio-guadiana",     "atlantica",    "Guadiana"),
  rio("rio-guadalquivir", "atlantica",    "Guadalquivir"),
  // Vertiente mediterránea (3)
  rio("rio-ebro",         "mediterranea", "Ebro"),
  rio("rio-jucar",        "mediterranea", "Júcar"),
  rio("rio-segura",       "mediterranea", "Segura")
];
