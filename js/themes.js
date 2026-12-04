/* Registro de temas de juego.
 *
 * Permite al motor y a la interfaz elegir el conjunto de datos y el mapa
 * según el tema, sin tocar ELEMENTS ni RELIEF.
 */

const THEMES = {
  politico: { label: "Comunidades y provincias", elements: ELEMENTS, mapId: "map" },
  relieve:  { label: "Relieve",                  elements: RELIEF,   mapId: "map-relieve" },
  rios:     { label: "Ríos",                     elements: RIVERS,   mapId: "map-rios" }
};

/* Áreas de la pantalla inicial (SPEC 04). Cada área lista sus temas.
 * "tablas" no está en THEMES: no tiene lista de elementos ni mapa, y se
 * gestiona con su propio menú y su propio motor (js/math.js). */
const AREAS = {
  sociales:    { label: "Sociales",    themes: ["politico", "relieve", "rios"] },
  matematicas: { label: "Matemáticas", themes: ["tablas"] }
};
