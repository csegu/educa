/* Progreso guardado en localStorage, clave "educa:v1:progress".
 * Si localStorage falla (modo privado, bloqueado, lleno), se usa un objeto en
 * memoria: la app sigue funcionando, pero el progreso no se conserva.
 *
 * Formato:
 * { version: 1,
 *   elements: { "prov-alicante": { seen: 7, correct: 5, lastSeen: "2026-11-26" } },
 *   stats: { totalScore: 340, bestStreak: 8, gamesPlayed: 12 } }
 */

var PROGRESS_KEY = "educa:v1:progress";
var progressCache = null;

function emptyProgress() {
  return {
    version: 1,
    elements: {},
    stats: { totalScore: 0, bestStreak: 0, gamesPlayed: 0 }
  };
}

function todayISO() {
  var d = new Date();
  var m = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}

function normalizeProgress(p) {
  var base = emptyProgress();
  if (!p || typeof p !== "object" || p.version !== 1) return base;
  if (p.elements && typeof p.elements === "object") base.elements = p.elements;
  if (p.stats && typeof p.stats === "object") {
    base.stats.totalScore = Number(p.stats.totalScore) || 0;
    base.stats.bestStreak = Number(p.stats.bestStreak) || 0;
    base.stats.gamesPlayed = Number(p.stats.gamesPlayed) || 0;
  }
  return base;
}

function loadProgress() {
  if (progressCache) return progressCache;
  var parsed = null;
  try {
    var raw = window.localStorage.getItem(PROGRESS_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch (e) {
    parsed = null; // sin localStorage o JSON corrupto: se empieza de cero
  }
  progressCache = normalizeProgress(parsed);
  return progressCache;
}

function saveProgress() {
  var p = loadProgress();
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    return true;
  } catch (e) {
    return false; // se mantiene en memoria
  }
}

function recordAnswer(id, correct) {
  var p = loadProgress();
  var e = p.elements[id] || { seen: 0, correct: 0, lastSeen: null };
  e.seen += 1;
  if (correct) e.correct += 1;
  e.lastSeen = todayISO();
  p.elements[id] = e;
  saveProgress();
  return e;
}

/* Al terminar una partida: suma puntos, actualiza mejor racha y partidas. */
function recordGameEnd(score, bestStreak) {
  var p = loadProgress();
  p.stats.totalScore += score;
  p.stats.gamesPlayed += 1;
  if (bestStreak > p.stats.bestStreak) p.stats.bestStreak = bestStreak;
  saveProgress();
  return p.stats;
}

function getElementStats(id) {
  var e = loadProgress().elements[id];
  return e ? e : { seen: 0, correct: 0, lastSeen: null };
}
