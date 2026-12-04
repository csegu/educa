/* Interfaz de Matemáticas (SPEC 04): menú de las tablas de multiplicar.
 * Depende de: Ui (js/ui.js), MathGame (js/math.js) y data/math.js. */
var MathUi = (function () {
  /* Configuración del menú. Las tablas elegidas NO se guardan: siempre
   * empieza sin ninguna marcada. */
  var config = { mode: "quick", tables: [] };
  var mg = null;   // partida en curso (MathGame)

  function $(id) { return document.getElementById(id); }

  function isSelected(n) { return config.tables.indexOf(n) !== -1; }

  function setTableButton(btn, on) {
    btn.classList.toggle("selected", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  /* Refleja config.tables en las casillas, el botón de jugar y el aviso. */
  function refreshMenu() {
    document.querySelectorAll("#math-tables .table-opt").forEach(function (btn) {
      setTableButton(btn, isSelected(parseInt(btn.getAttribute("data-table"), 10)));
    });
    var none = config.tables.length === 0;
    $("btn-play-math").disabled = none;
    $("math-hint").textContent = none
      ? "Marca al menos una tabla para jugar."
      : config.tables.length === 1
        ? "Tabla del " + config.tables[0] + "."
        : config.tables.length === MUL_MAX - MUL_MIN + 1
          ? "Todas las tablas."
          : "Tablas: " + config.tables.join(", ") + ".";
  }

  function toggleTable(n) {
    var i = config.tables.indexOf(n);
    if (i === -1) config.tables.push(n); else config.tables.splice(i, 1);
    config.tables.sort(function (a, b) { return a - b; });
    refreshMenu();
    console.debug("Configuración (tablas):", JSON.stringify(config));
  }

  function selectAll() {
    config.tables = [];
    for (var n = MUL_MIN; n <= MUL_MAX; n++) config.tables.push(n);
    refreshMenu();
    console.debug("Configuración (tablas):", JSON.stringify(config));
  }

  function initMenu() {
    var grid = $("math-tables");
    for (var n = MUL_MIN; n <= MUL_MAX; n++) {
      (function (n) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt table-opt";
        btn.setAttribute("data-table", String(n));
        btn.setAttribute("aria-label", "Tabla del " + n);
        btn.textContent = String(n);
        btn.addEventListener("click", function () { toggleTable(n); });
        grid.appendChild(btn);
      })(n);
    }
    $("math-all").addEventListener("click", selectAll);

    var group = $("math-mode");
    group.querySelectorAll(".opt").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.classList.contains("selected") ? "true" : "false");
      btn.addEventListener("click", function () {
        group.querySelectorAll(".opt").forEach(function (b) {
          b.classList.remove("selected");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("selected");
        btn.setAttribute("aria-pressed", "true");
        config.mode = btn.getAttribute("data-value");
        console.debug("Configuración (tablas):", JSON.stringify(config));
      });
    });

    $("btn-play-math").addEventListener("click", startGame);
    $("btn-progress-math").addEventListener("click", function () {
      Ui.showProgress("screen-menu-math", "tablas");
    });
    refreshMenu();
  }

  /* ---------------- Partida ---------------- */

  var MAX_DIGITS = 3;      // la respuesta más larga es 144
  var typed = "";          // respuesta que se está escribiendo
  var locked = false;      // true mientras se muestra el feedback

  function onPlayScreen() { return !$("screen-play-math").hidden; }

  function renderAnswer() {
    var a = $("math-answer");
    a.textContent = typed === "" ? "?" : typed;
    a.classList.toggle("empty", typed === "");
    $("math-check").disabled = typed === "";
  }

  function updateHud() {
    $("math-count").textContent = mg.phase === "review"
      ? "Repaso"
      : Math.min(mg.asked, mg.total) + "/" + mg.total;
    $("math-score").textContent = mg.score;
    $("math-streak").textContent = mg.streak;
    $("math-phase").hidden = mg.phase !== "review";
  }

  function startGame() {
    if (config.tables.length === 0) return;
    mg = MathGame.start({ mode: config.mode, tables: config.tables.slice() });
    console.debug("Partida de tablas:", JSON.stringify({ mode: mg.mode, tables: mg.tables }), "preguntas:", mg.total);
    Ui.show("screen-play-math");
    nextQuestion();
  }

  function nextQuestion() {
    var id = MathGame.next(mg);
    if (id === null) { endGame(); return; }
    var op = MathGame.operation(id);
    typed = "";
    locked = false;
    $("math-feedback").hidden = true;
    $("math-keypad").hidden = false;
    $("math-answer").classList.remove("ok", "bad");
    $("math-op").textContent = op.a + " × " + op.b;
    renderAnswer();
    updateHud();
  }

  function opText(op) { return op.a + " × " + op.b; }

  function hasMoreQuestions() {
    return mg.queue.length > 0 || (mg.phase === "main" && mg.retry.length > 0);
  }

  function endGame() {
    var g = mg;
    mg = null;
    recordGameEnd(g.score, g.bestStreak);
    Ui.showEnd({
      score: g.score, hits: g.hits, answered: g.answered, bestStreak: g.bestStreak,
      missed: g.missed.map(function (id) {
        var op = MathGame.operation(id);
        return opText(op) + " = " + op.answer;
      }),
      perfectText: "¡Sin ningún fallo! Eres una crack de las tablas.",
      onAgain: startGame,
      onMenu: function () { Ui.refreshMenuStats(); Ui.show("screen-menu-math"); }
    });
  }

  /* Comprueba la respuesta escrita: la guarda, enseña el resultado y espera a "Siguiente". */
  function submit() {
    var given = typed;
    var op = MathGame.operation(mg.currentId);
    var result = MathGame.answer(mg, given);
    if (result === null) return;
    locked = true;
    recordAnswer(result.correctId, result.correct);
    updateHud();
    var text;
    if (result.correct) {
      text = "¡Correcto! +" + result.points + " puntos";
      if (result.streak >= 2) text += " · racha de " + result.streak + " 🔥";
    } else {
      text = "No era " + parseInt(given, 10) + ". " + opText(op) + " = " + result.correctAnswer +
        (mg.phase === "main" ? ". La repasaremos luego." : ".");
    }
    $("math-answer").classList.add(result.correct ? "ok" : "bad");
    if (!result.correct) $("math-answer").textContent = String(result.correctAnswer);
    $("math-check").disabled = true;
    var fb = $("math-feedback");
    fb.className = "feedback " + (result.correct ? "ok" : "bad");
    $("math-feedback-text").textContent = text;
    $("math-next").textContent = hasMoreQuestions() ? "Siguiente" : "Ver resultado";
    $("math-keypad").hidden = true;
    fb.hidden = false;
  }

  /* Único punto de entrada de las teclas, tanto del teclado en pantalla como
   * del físico: "0"-"9", "back" y "enter". Así una pulsación nunca cuenta dos veces. */
  function press(key) {
    if (!mg) return;
    if (locked) {                                  // feedback en pantalla: Enter pasa a la siguiente
      if (key === "enter") nextQuestion();
      return;
    }
    if (!mg.awaiting) return;
    if (/^[0-9]$/.test(key)) {
      if (typed === "0") typed = "";               // sin ceros a la izquierda
      if (typed.length < MAX_DIGITS) typed += key;
    } else if (key === "back") {
      typed = typed.slice(0, -1);
    } else if (key === "enter") {
      if (typed === "") return;                    // una respuesta vacía no se envía
      submit();
      return;
    }
    renderAnswer();
  }

  function initPlay() {
    var pad = $("math-keypad");
    function addKey(label, key, cls, aria) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "key " + (cls || "");
      b.textContent = label;
      if (aria) b.setAttribute("aria-label", aria);
      // Sin foco al pulsar con ratón o con el dedo: así Enter y Espacio no repiten la tecla.
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () { press(key); });
      pad.appendChild(b);
      return b;
    }
    for (var d = 1; d <= 9; d++) addKey(String(d), String(d));
    addKey("Borrar", "back", "key-action");
    addKey("0", "0");
    addKey("Comprobar", "enter", "key-action key-check").id = "math-check";

    document.addEventListener("keydown", function (e) {
      if (!onPlayScreen() || e.ctrlKey || e.metaKey || e.altKey) return;
      var key = null;
      if (/^[0-9]$/.test(e.key)) key = e.key;
      else if (e.key === "Backspace") key = "back";
      else if (e.key === "Enter") key = "enter";
      if (key === null) return;
      e.preventDefault();      // Enter no debe activar además un botón con foco
      if (!e.repeat) press(key);
    });

    $("math-next").addEventListener("click", function () { if (mg && locked) nextQuestion(); });

    $("btn-math-quit").addEventListener("click", function () {
      if (mg && mg.answered > 0 && mg.phase !== "done") recordGameEnd(mg.score, mg.bestStreak);
      mg = null;
      Ui.refreshMenuStats();
      Ui.show("screen-menu-math");
    });
  }

  function init() { initMenu(); initPlay(); }

  return { init: init, config: config, press: press, game: function () { return mg; } };
})();
