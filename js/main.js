/* Arranque de la app. */

/* Comprobación de datos: avisa en consola si algún elemento no tiene su zona
 * en el SVG, o si hay zonas en el SVG sin elemento. */
function checkData() {
  var problems = 0;
  ELEMENTS.forEach(function (el) {
    if (!document.getElementById(el.svgId)) {
      console.warn("Falta en el SVG el id:", el.svgId);
      problems++;
    }
  });
  document.querySelectorAll("#map .zone, #map .ccaa").forEach(function (node) {
    if (!getElementBySvgId(node.id)) {
      console.warn("Zona del SVG sin elemento de datos:", node.id);
      problems++;
    }
  });
  if (problems === 0) {
    console.info("Datos correctos: " + ELEMENTS.length + " elementos, todos con su zona en el mapa.");
  }
  return problems === 0;
}

document.addEventListener("DOMContentLoaded", function () {
  Ui.init();
  checkData();
});
