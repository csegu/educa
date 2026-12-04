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
