/* Motor de las tablas de multiplicar (SPEC 04). Sin DOM ni almacenamiento:
 * se puede probar desde la consola o con Node.
 *
 *   var g = MathGame.start({ mode: "quick", tables: [7, 8] });
 *   MathGame.next(g);               // -> id de la operación ("mul-7x8") o null si terminó
 *   MathGame.answer(g, "56");       // -> { correct, points, correctId, correctAnswer, streak }
 *                                   //    o null si la respuesta está vacía o no hay pregunta
 *
 * mode:   "quick" (10 operaciones al azar de las tablas elegidas, sin repetir;
 *         si hay menos de 10, todas) | "complete" (las 12 de cada tabla elegida)
 * tables: primeros factores elegidos (1 a 12). La tabla `n` son n × 1 … n × 12.
 *
 * Fases: "main" -> "review" (repite una vez las falladas) -> "done".
 * Los puntos y la racha son los de Game (POINTS_HIT y streakBonus).
 * Depende de: data/math.js y js/game.js.
 */
var MathGame = (function () {
  var QUICK_QUESTIONS = 10;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* Operación por id. */
  function operation(id) {
    for (var i = 0; i < MULTIPLICATIONS.length; i++) {
      if (MULTIPLICATIONS[i].id === id) return MULTIPLICATIONS[i];
    }
    return null;
  }

  /* Operaciones de las tablas elegidas (tablas repetidas o fuera de 1-12 se ignoran). */
  function pool(tables) {
    return MULTIPLICATIONS.filter(function (m) {
      return tables.indexOf(m.a) !== -1;
    });
  }

  function start(config) {
    var tables = (config.tables || []).filter(function (t, i, arr) {
      return t >= MUL_MIN && t <= MUL_MAX && arr.indexOf(t) === i;
    }).sort(function (x, y) { return x - y; });
    var all = shuffle(pool(tables));
    var main = config.mode === "quick" ? all.slice(0, QUICK_QUESTIONS) : all;
    return {
      mode: config.mode,
      tables: tables,
      phase: "main",
      queue: main.map(function (m) { return m.id; }),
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
      awaiting: false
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

  /* Entero a partir de lo escrito (número o cadena de dígitos), o null si está vacío o no es válido. */
  function parseAnswer(value) {
    if (typeof value === "number") return isFinite(value) && value % 1 === 0 ? value : null;
    if (typeof value !== "string" || !/^\d+$/.test(value.trim())) return null;
    return parseInt(value.trim(), 10);
  }

  /* Registra la respuesta. Una respuesta vacía no se envía: devuelve null y la pregunta sigue pendiente. */
  function answer(g, value) {
    if (!g.awaiting) return null;
    var given = parseAnswer(value);
    if (given === null) return null;
    var correctId = g.currentId;
    var correctAnswer = operation(correctId).answer;
    var correct = given === correctAnswer;
    var points = 0;
    if (correct) {
      points = Game.POINTS_HIT + Game.streakBonus(g.streak);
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
      correctAnswer: correctAnswer,
      streak: g.streak
    };
  }

  return {
    QUICK_QUESTIONS: QUICK_QUESTIONS,
    operation: operation,
    pool: pool,
    start: start,
    next: next,
    answer: answer
  };
})();
