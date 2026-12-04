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

/* Igual que checkData, para el mapa del relieve (#map-relieve). */
function checkReliefData() {
  var problems = 0;
  var map = document.getElementById("map-relieve");
  if (!map) {
    console.warn("Falta el mapa del relieve (#map-relieve).");
    return false;
  }
  RELIEF.forEach(function (el) {
    if (!map.querySelector("#" + el.svgId)) {
      console.warn("Falta en el SVG del relieve el id:", el.svgId);
      problems++;
    }
  });
  map.querySelectorAll(".relief-zones .zone, .relief-points .point").forEach(function (node) {
    var known = RELIEF.some(function (el) { return el.svgId === node.id; });
    if (!known) {
      console.warn("Zona del SVG del relieve sin elemento de datos:", node.id);
      problems++;
    }
  });
  if (problems === 0) {
    console.info("Datos del relieve correctos: " + RELIEF.length + " elementos, todos con su zona en el mapa.");
  }
  return problems === 0;
}

/* Igual que checkData, para el mapa de ríos (#map-rios). */
function checkRiversData() {
  var problems = 0;
  var map = document.getElementById("map-rios");
  if (!map) {
    console.warn("Falta el mapa de ríos (#map-rios).");
    return false;
  }
  RIVERS.forEach(function (el) {
    if (!map.querySelector("#" + el.svgId)) {
      console.warn("Falta en el SVG de ríos el id:", el.svgId);
      problems++;
    }
  });
  map.querySelectorAll(".river-lines .river").forEach(function (node) {
    var known = RIVERS.some(function (el) { return el.svgId === node.id; });
    if (!known) {
      console.warn("Río del SVG sin elemento de datos:", node.id);
      problems++;
    }
  });
  if (problems === 0) {
    console.info("Datos de los ríos correctos: " + RIVERS.length + " elementos, todos con su trazo en el mapa.");
  }
  return problems === 0;
}

document.addEventListener("DOMContentLoaded", function () {
  Ui.init();
  MathUi.init();
  checkData();
  checkReliefData();
  checkRiversData();
});
