/* Motor de preguntas. Sin DOM ni almacenamiento: se puede probar desde la consola.
 *
 *   var g = Game.start({ kind: "where", level: "ccaa", mode: "quick" });
 *   var r = Game.start({ theme: "relieve", kind: "name", level: "mixed",
 *                        mode: "complete", includePeaks: true });
 *   Game.next(g);                 // -> id del elemento a preguntar, o null si terminó
 *   Game.answer(g, g.currentId);  // -> { correct, points, correctId, correctOption, streak }
 *
 * En "watershed" la respuesta es el id de una vertiente (VERTIENTES), no de un
 * río: correctId sigue siendo el río preguntado (para guardar su progreso) y
 * correctOption la vertiente correcta.
 *
 * kind:  "where" (¿dónde está X?) | "name" (¿cómo se llama esto?)
 *        | "watershed" (¿a qué vertiente va este río?, solo en "rios")
 * theme: "politico" (por defecto) | "relieve" | "rios"
 * level: "ccaa" | "provincia" | "mixed"          (tema político)
 *        "relieve" (sin selección de nivel: los 15 elementos que no son picos)
 *        "rio" (ríos: sin selección de nivel, los 8 ríos)
 * includePeaks: solo en "relieve"; añade los picos (type "point") a cualquier nivel
 * mode:  "quick" (10 preguntas, 5 en ríos, + repaso) | "complete" (todo el mapa + repaso)
 *
 * Fases: "main" (preguntas normales) -> "review" (repite una vez las falladas)
 * -> "done". En "complete", cada elemento se pregunta exactamente una vez en
 * la fase principal; los fallos se repiten solo en la ronda de repaso.
 */
var Game = (function () {
  var QUICK_QUESTIONS = 10;
  var RIVERS_QUICK_QUESTIONS = 5;   // el tema de ríos solo tiene 8 elementos
  var POINTS_HIT = 10;
  var STREAK_BONUS_STEP = 2;
  var STREAK_BONUS_MAX = 10;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function isZone(el) { return el.type === "zone"; }

  function themeElements(theme) {
    return THEMES[theme || "politico"].elements;
  }

  /* Elemento por id dentro de un tema (los ids no chocan entre temas). */
  function element(theme, id) {
    var list = themeElements(theme);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  /* Elementos que se preguntan en un nivel. En el tema político solo zonas.
   * El relieve no tiene niveles: son los 15 elementos que no son picos, y los
   * picos entran solo si includePeaks es true. */
  function pool(theme, level, includePeaks) {
    theme = theme || "politico";
    return themeElements(theme).filter(function (el) {
      if (theme === "relieve") {
        if (el.kind === "pico") return includePeaks === true;
        return true;
      }
      if (theme === "rios") return true;
      if (!isZone(el)) return false;
      return level === "mixed" ? true : el.levels.indexOf(level) !== -1;
    });
  }

  function start(config) {
    var theme = config.theme || "politico";
    var includePeaks = theme === "relieve" && config.includePeaks === true;
    var all = shuffle(pool(theme, config.level, includePeaks));
    var quick = theme === "rios" ? RIVERS_QUICK_QUESTIONS : QUICK_QUESTIONS;
    var main = config.mode === "quick" ? all.slice(0, quick) : all;
    return {
      theme: theme,
      includePeaks: includePeaks,
      kind: config.kind,
      level: config.level,
      mode: config.mode,
      phase: "main",
      queue: main.map(function (el) { return el.id; }),
      retry: [],
      currentId: null,
      total: main.length,      // preguntas de la fase principal
      asked: 0,                // preguntas principales ya mostradas
      answered: 0,             // respuestas totales (principal + repaso)
      hits: 0,
      missed: [],              // ids fallados (sin duplicados), para la pantalla final
      score: 0,
      streak: 0,
      bestStreak: 0,
      awaiting: false          // hay una pregunta pendiente de respuesta
    };
  }

  /* Siguiente pregunta. Devuelve su id o null si la partida terminó. */
  function next(g) {
    if (g.awaiting) return g.currentId;
    if (g.queue.length === 0) {
      if (g.phase === "main" && g.retry.length > 0) {
        g.phase = "review";
        g.queue = shuffle(g.retry);
        g.retry = [];
      } else {
        g.phase = "done";
        g.currentId = null;
        return null;
      }
    }
    g.currentId = g.queue.shift();
    g.awaiting = true;
    if (g.phase === "main") g.asked += 1;
    return g.currentId;
  }

  function streakBonus(streakBefore) {
    return Math.min(STREAK_BONUS_MAX, STREAK_BONUS_STEP * streakBefore);
  }

  /* Registra la respuesta (id del elemento elegido). */
  function answer(g, chosenId) {
    if (!g.awaiting) return null;
    var correctId = g.currentId;
    var correctOption = g.kind === "watershed"
      ? element(g.theme, correctId).vertiente
      : correctId;
    var correct = chosenId === correctOption;
    var points = 0;
    if (correct) {
      points = POINTS_HIT + streakBonus(g.streak);
      g.score += points;
      g.streak += 1;
      g.hits += 1;
      if (g.streak > g.bestStreak) g.bestStreak = g.streak;
    } else {
      g.streak = 0;
      if (g.phase === "main") g.retry.push(correctId);
      if (g.missed.indexOf(correctId) === -1) g.missed.push(correctId);
    }
    g.answered += 1;
    g.awaiting = false;
    return {
      correct: correct,
      points: points,
      correctId: correctId,
      correctOption: correctOption,
      streak: g.streak
    };
  }

  function displayKey(el) { return displayName(el).toLowerCase(); }

  /* Nivel con el que se eligen los distractores: el de la pregunta. */
  function optionLevel(el, config) {
    if (el.levels.length === 1) return el.levels[0];
    if (config.level === "ccaa" || config.level === "provincia") return config.level;
    return "provincia"; // uniprovincial en nivel mixto
  }

  /* 4 opciones (ids) para "¿Cómo se llama esto?": la correcta una sola vez, sin
   * nombres repetidos, del mismo nivel; si es posible, de la misma comunidad. */
  function options(g, id) {
    var el = element(g.theme, id);
    var relief = g.theme === "relieve";
    var lvl = relief ? "relieve" : optionLevel(el, g);
    var used = {};
    used[displayKey(el)] = true;
    var candidates = pool(g.theme, lvl, g.includePeaks).filter(function (c) {
      if (c.id === id) return false;
      return !used[displayKey(c)];
    });
    /* Político: misma comunidad primero. Relieve: mismo kind primero. */
    function sameGroup(c) {
      return relief ? c.kind === el.kind : (c.parentId || c.id) === (el.parentId || el.id);
    }
    var near = shuffle(candidates.filter(sameGroup));
    var far = shuffle(candidates.filter(function (c) { return !sameGroup(c); }));
    var picked = [];
    near.concat(far).forEach(function (c) {
      if (picked.length >= 3 || used[displayKey(c)]) return;
      used[displayKey(c)] = true;
      picked.push(c.id);
    });
    return shuffle(picked.concat([id]));
  }

  /* Las 2 vertientes (ids de VERTIENTES), siempre en el mismo orden. */
  function watershedOptions() {
    return VERTIENTES.map(function (v) { return v.id; });
  }

  return {
    QUICK_QUESTIONS: QUICK_QUESTIONS,
    RIVERS_QUICK_QUESTIONS: RIVERS_QUICK_QUESTIONS,
    POINTS_HIT: POINTS_HIT,
    pool: pool,
    element: element,
    start: start,
    next: next,
    answer: answer,
    options: options,
    watershedOptions: watershedOptions,
    streakBonus: streakBonus
  };
})();
