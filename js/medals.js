/* Medallas: se calculan a partir del progreso, no se guardan.
 *
 * Una comunidad tiene medalla solo si ella y todas sus provincias se han
 * preguntado al menos MEDAL_MIN_SEEN veces. Entonces, según el % de aciertos
 * acumulado: bronce >= 60 %, plata >= 80 %, oro >= 95 %.
 * Los umbrales son constantes: se pueden ajustar sin tocar los datos guardados.
 *
 * El tema "Relieve" tiene una única medalla (computeReliefMedal) con las mismas
 * reglas, calculada con todos los elementos de RELIEF salvo los picos, que solo
 * cuentan si includePeaks es true.
 *
 * El tema "Ríos" tiene otra única medalla (computeRiverMedal) con los 8 ríos y
 * las mismas reglas. Las respuestas de vertiente cuentan como respuestas del río.
 *
 * Las tablas de multiplicar tienen una medalla por tabla (computeTableMedal).
 */

var MEDAL_MIN_SEEN = 3;
var MEDAL_THRESHOLDS = [
  { medal: "oro", min: 0.95 },
  { medal: "plata", min: 0.80 },
  { medal: "bronce", min: 0.60 }
];

/* Elementos que cuentan para la medalla de una comunidad: ella y sus provincias. */
function medalMembers(ccaaId) {
  var members = [getElement(ccaaId)];
  ELEMENTS.forEach(function (el) {
    if (el.parentId === ccaaId) members.push(el);
  });
  return members;
}

/* Medalla a partir de una lista de elementos. */
function medalFromMembers(members, p) {
  var seenTotal = 0, correctTotal = 0, pending = 0;
  members.forEach(function (el) {
    var s = p.elements[el.id] || { seen: 0, correct: 0 };
    seenTotal += s.seen;
    correctTotal += s.correct;
    if (s.seen < MEDAL_MIN_SEEN) pending += 1;
  });
  var pct = seenTotal > 0 ? correctTotal / seenTotal : null;
  var medal = null;
  if (pending === 0 && pct !== null) {
    for (var i = 0; i < MEDAL_THRESHOLDS.length; i++) {
      if (pct >= MEDAL_THRESHOLDS[i].min) { medal = MEDAL_THRESHOLDS[i].medal; break; }
    }
  }
  return { medal: medal, pct: pct, seenTotal: seenTotal, pending: pending, total: members.length };
}

/* progress opcional (para pruebas); por defecto, el guardado.
 * Devuelve { medal: "oro"|"plata"|"bronce"|null, pct: 0..1|null, seenTotal,
 *            pending, total } */
function computeMedal(ccaaId, progress) {
  return medalFromMembers(medalMembers(ccaaId), progress || loadProgress());
}

/* Elementos que cuentan para la medalla de Relieve. */
function reliefMedalMembers(includePeaks) {
  return RELIEF.filter(function (el) {
    return el.kind !== "pico" || includePeaks === true;
  });
}

/* Medalla única de Relieve. Mismo formato que computeMedal. */
function computeReliefMedal(includePeaks, progress) {
  return medalFromMembers(reliefMedalMembers(includePeaks), progress || loadProgress());
}

/* Medalla única de Ríos, con los 8 elementos de RIVERS. Mismo formato que
 * computeMedal. */
function computeRiverMedal(progress) {
  return medalFromMembers(RIVERS, progress || loadProgress());
}

/* Comunidades (elementos de nivel "ccaa") con su medalla. */
function allMedals(progress) {
  return ELEMENTS.filter(function (el) { return el.levels.indexOf("ccaa") !== -1; })
    .map(function (el) {
      var m = computeMedal(el.id, progress);
      m.element = el;
      return m;
    });
}

/* Tablas de multiplicar (SPEC 04): una medalla por tabla, con las mismas reglas.
 * La tabla n son sus 12 operaciones n × 1 … n × 12 (el primer factor es n). */
function tableMedalMembers(n) {
  return MULTIPLICATIONS.filter(function (m) { return m.a === n; });
}

/* Medalla de la tabla n. Mismo formato que computeMedal. */
function computeTableMedal(n, progress) {
  return medalFromMembers(tableMedalMembers(n), progress || loadProgress());
}

/* Las 12 medallas, de la tabla del 1 a la del 12. Cada una lleva `table`. */
function allTableMedals(progress) {
  var list = [];
  for (var n = MUL_MIN; n <= MUL_MAX; n++) {
    var m = computeTableMedal(n, progress);
    m.table = n;
    list.push(m);
  }
  return list;
}
