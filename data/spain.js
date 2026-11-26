/* Datos de España: comunidades autónomas y provincias.
 *
 * Aquí están TODOS los nombres. Para corregir una ortografía o añadir una
 * lengua, edita solo este fichero.
 *
 * - Cada zona del mapa es un único elemento.
 * - Una comunidad uniprovincial (Madrid, Asturias, Cantabria, La Rioja, Murcia,
 *   Navarra, Baleares) NO duplica su provincia: es un solo elemento que cuenta
 *   en los dos niveles (levels: ["ccaa", "provincia"]).
 * - Ceuta y Melilla son elementos de nivel "ccaa" (ciudades autónomas).
 * - svgId es el id del <path> o <g> en el SVG de index.html.
 */

function zone(id, levels, parentId, names) {
  return {
    id: id,
    type: "zone",          // "zone" ahora; "line" y "point" en specs futuras
    levels: levels,
    parentId: parentId,
    svgId: id,
    names: names.map(function (n) { return { lang: n[0], text: n[1] }; })
  };
}

const CCAA_ONLY = ["ccaa"];
const PROV_ONLY = ["provincia"];
const BOTH = ["ccaa", "provincia"];

const ELEMENTS = [
  /* ---------- Comunidades pluriprovinciales ---------- */
  zone("ccaa-andalucia", CCAA_ONLY, null, [["es", "Andalucía"]]),
  zone("ccaa-aragon", CCAA_ONLY, null, [["es", "Aragón"]]),
  zone("ccaa-canarias", CCAA_ONLY, null, [["es", "Canarias"]]),
  zone("ccaa-castilla-la-mancha", CCAA_ONLY, null, [["es", "Castilla-La Mancha"]]),
  zone("ccaa-castilla-y-leon", CCAA_ONLY, null, [["es", "Castilla y León"]]),
  zone("ccaa-cataluna", CCAA_ONLY, null, [["es", "Cataluña"], ["ca", "Catalunya"]]),
  zone("ccaa-extremadura", CCAA_ONLY, null, [["es", "Extremadura"]]),
  zone("ccaa-galicia", CCAA_ONLY, null, [["es", "Galicia"]]),
  zone("ccaa-pais-vasco", CCAA_ONLY, null, [["es", "País Vasco"], ["eu", "Euskadi"]]),
  zone("ccaa-valencia", CCAA_ONLY, null, [["es", "Comunidad Valenciana"], ["va", "Comunitat Valenciana"]]),

  /* ---------- Comunidades uniprovinciales (cuentan en ambos niveles) ---------- */
  zone("ccaa-asturias", BOTH, null, [["es", "Principado de Asturias"], ["ast", "Asturies"]]),
  zone("ccaa-baleares", BOTH, null, [["es", "Islas Baleares"], ["ca", "Illes Balears"]]),
  zone("ccaa-cantabria", BOTH, null, [["es", "Cantabria"]]),
  zone("ccaa-la-rioja", BOTH, null, [["es", "La Rioja"]]),
  zone("ccaa-madrid", BOTH, null, [["es", "Comunidad de Madrid"]]),
  zone("ccaa-murcia", BOTH, null, [["es", "Región de Murcia"]]),
  zone("ccaa-navarra", BOTH, null, [["es", "Navarra"], ["eu", "Nafarroa"]]),

  /* ---------- Ciudades autónomas ---------- */
  zone("ccaa-ceuta", CCAA_ONLY, null, [["es", "Ceuta"]]),
  zone("ccaa-melilla", CCAA_ONLY, null, [["es", "Melilla"]]),

  /* ---------- Provincias: Andalucía ---------- */
  zone("prov-almeria", PROV_ONLY, "ccaa-andalucia", [["es", "Almería"]]),
  zone("prov-cadiz", PROV_ONLY, "ccaa-andalucia", [["es", "Cádiz"]]),
  zone("prov-cordoba", PROV_ONLY, "ccaa-andalucia", [["es", "Córdoba"]]),
  zone("prov-granada", PROV_ONLY, "ccaa-andalucia", [["es", "Granada"]]),
  zone("prov-huelva", PROV_ONLY, "ccaa-andalucia", [["es", "Huelva"]]),
  zone("prov-jaen", PROV_ONLY, "ccaa-andalucia", [["es", "Jaén"]]),
  zone("prov-malaga", PROV_ONLY, "ccaa-andalucia", [["es", "Málaga"]]),
  zone("prov-sevilla", PROV_ONLY, "ccaa-andalucia", [["es", "Sevilla"]]),

  /* Aragón */
  zone("prov-huesca", PROV_ONLY, "ccaa-aragon", [["es", "Huesca"]]),
  zone("prov-teruel", PROV_ONLY, "ccaa-aragon", [["es", "Teruel"]]),
  zone("prov-zaragoza", PROV_ONLY, "ccaa-aragon", [["es", "Zaragoza"]]),

  /* Canarias */
  zone("prov-las-palmas", PROV_ONLY, "ccaa-canarias", [["es", "Las Palmas"]]),
  zone("prov-santa-cruz-de-tenerife", PROV_ONLY, "ccaa-canarias", [["es", "Santa Cruz de Tenerife"]]),

  /* Castilla-La Mancha */
  zone("prov-albacete", PROV_ONLY, "ccaa-castilla-la-mancha", [["es", "Albacete"]]),
  zone("prov-ciudad-real", PROV_ONLY, "ccaa-castilla-la-mancha", [["es", "Ciudad Real"]]),
  zone("prov-cuenca", PROV_ONLY, "ccaa-castilla-la-mancha", [["es", "Cuenca"]]),
  zone("prov-guadalajara", PROV_ONLY, "ccaa-castilla-la-mancha", [["es", "Guadalajara"]]),
  zone("prov-toledo", PROV_ONLY, "ccaa-castilla-la-mancha", [["es", "Toledo"]]),

  /* Castilla y León */
  zone("prov-avila", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Ávila"]]),
  zone("prov-burgos", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Burgos"]]),
  zone("prov-leon", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "León"]]),
  zone("prov-palencia", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Palencia"]]),
  zone("prov-salamanca", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Salamanca"]]),
  zone("prov-segovia", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Segovia"]]),
  zone("prov-soria", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Soria"]]),
  zone("prov-valladolid", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Valladolid"]]),
  zone("prov-zamora", PROV_ONLY, "ccaa-castilla-y-leon", [["es", "Zamora"]]),

  /* Cataluña */
  zone("prov-barcelona", PROV_ONLY, "ccaa-cataluna", [["es", "Barcelona"]]),
  zone("prov-girona", PROV_ONLY, "ccaa-cataluna", [["es", "Gerona"], ["ca", "Girona"]]),
  zone("prov-lleida", PROV_ONLY, "ccaa-cataluna", [["es", "Lérida"], ["ca", "Lleida"]]),
  zone("prov-tarragona", PROV_ONLY, "ccaa-cataluna", [["es", "Tarragona"]]),

  /* Extremadura */
  zone("prov-badajoz", PROV_ONLY, "ccaa-extremadura", [["es", "Badajoz"]]),
  zone("prov-caceres", PROV_ONLY, "ccaa-extremadura", [["es", "Cáceres"]]),

  /* Galicia */
  zone("prov-a-coruna", PROV_ONLY, "ccaa-galicia", [["es", "A Coruña"]]),
  zone("prov-lugo", PROV_ONLY, "ccaa-galicia", [["es", "Lugo"]]),
  zone("prov-ourense", PROV_ONLY, "ccaa-galicia", [["es", "Orense"], ["gl", "Ourense"]]),
  zone("prov-pontevedra", PROV_ONLY, "ccaa-galicia", [["es", "Pontevedra"]]),

  /* País Vasco */
  zone("prov-alava", PROV_ONLY, "ccaa-pais-vasco", [["es", "Álava"], ["eu", "Araba"]]),
  zone("prov-gipuzkoa", PROV_ONLY, "ccaa-pais-vasco", [["es", "Guipúzcoa"], ["eu", "Gipuzkoa"]]),
  zone("prov-bizkaia", PROV_ONLY, "ccaa-pais-vasco", [["es", "Vizcaya"], ["eu", "Bizkaia"]]),

  /* Comunidad Valenciana */
  zone("prov-alicante", PROV_ONLY, "ccaa-valencia", [["es", "Alicante"], ["va", "Alacant"]]),
  zone("prov-castellon", PROV_ONLY, "ccaa-valencia", [["es", "Castellón"], ["va", "Castelló"]]),
  zone("prov-valencia", PROV_ONLY, "ccaa-valencia", [["es", "Valencia"], ["va", "València"]])
];

/* Nombre para mostrar: todos los nombres distintos, "es" primero.
 * Ej.: "Comunidad Valenciana / Comunitat Valenciana". */
function displayName(el) {
  var seen = [];
  el.names.forEach(function (n) {
    if (seen.indexOf(n.text) === -1) seen.push(n.text);
  });
  return seen.join(" / ");
}

function getElement(id) {
  for (var i = 0; i < ELEMENTS.length; i++) {
    if (ELEMENTS[i].id === id) return ELEMENTS[i];
  }
  return null;
}

function getElementBySvgId(svgId) {
  for (var i = 0; i < ELEMENTS.length; i++) {
    if (ELEMENTS[i].svgId === svgId) return ELEMENTS[i];
  }
  return null;
}
