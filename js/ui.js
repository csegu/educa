/* Pantallas y conexión entre el motor (game.js), el mapa (map.js) y el progreso. */
var Ui = (function () {
  var config = { kind: "where", level: "ccaa", mode: "quick" };
  var g = null;            // partida en curso
  var locked = true;       // true mientras se muestra el feedback
  var groupMode = false;   // la pregunta actual se responde a nivel de comunidad

  function $(id) { return document.getElementById(id); }

  function show(screenId) {
    document.querySelectorAll(".screen").forEach(function (s) {
      s.hidden = s.id !== screenId;
    });
    window.scrollTo(0, 0);
  }

  /* ---------------- Menú ---------------- */

  function initMenu() {
    document.querySelectorAll("#screen-menu .choice").forEach(function (fs) {
      var group = fs.getAttribute("data-group");
      fs.querySelectorAll(".opt").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.classList.contains("selected") ? "true" : "false");
        btn.addEventListener("click", function () {
          fs.querySelectorAll(".opt").forEach(function (b) {
            b.classList.remove("selected");
            b.setAttribute("aria-pressed", "false");
          });
          btn.classList.add("selected");
          btn.setAttribute("aria-pressed", "true");
          config[group] = btn.getAttribute("data-value");
          console.debug("Configuración:", JSON.stringify(config));
        });
      });
    });
    $("btn-play").addEventListener("click", function () { startGame(); });
    $("btn-progress").addEventListener("click", showProgress);
    refreshMenuStats();
  }

  function refreshMenuStats() {
    var s = loadProgress().stats;
    $("menu-stats").textContent = s.gamesPlayed > 0
      ? "Puntos totales: " + s.totalScore + " · Mejor racha: " + s.bestStreak +
        " · Partidas: " + s.gamesPlayed
      : "¡Todavía no has jugado ninguna partida!";
  }

  /* ---------------- Partida ---------------- */

  function startGame() {
    g = Game.start(config);
    console.debug("Partida:", config, "preguntas:", g.total);
    MapView.resetZoom();
    show("screen-play");
    nextQuestion();
  }

  function questionNoun(el) {
    if (el.levels.length === 1) return el.levels[0] === "ccaa" ? "comunidad" : "provincia";
    if (config.level === "ccaa") return "comunidad";
    if (config.level === "provincia") return "provincia";
    return "zona";
  }

  function updateHud() {
    var total = g.total;
    $("hud-count").textContent = g.phase === "review"
      ? "Repaso"
      : Math.min(g.asked, total) + "/" + total;
    $("hud-score").textContent = g.score;
    $("hud-streak").textContent = g.streak;
    $("phase-tag").hidden = g.phase !== "review";
  }

  function nextQuestion() {
    var id = Game.next(g);
    if (id === null) { endGame(); return; }
    var el = getElement(id);
    locked = false;
    MapView.clearHighlights();
    MapView.resetZoom();
    $("feedback").hidden = true;

    // ¿La pregunta se responde a nivel de comunidad (grupo) o de provincia?
    groupMode = config.level === "ccaa" ||
      (config.level === "mixed" && el.levels.length === 1 && el.levels[0] === "ccaa");
    MapView.setQuestionLevel(groupMode ? "ccaa" : "prov");

    updateHud();
    var q = $("question-text");
    var opts = $("options");
    opts.innerHTML = "";

    if (config.kind === "where") {
      q.textContent = "¿Dónde está ";
      var b = document.createElement("strong");
      b.textContent = displayName(el);
      q.appendChild(b);
      q.appendChild(document.createTextNode("?"));
      opts.hidden = true;
      MapView.setEnabled(true);
    } else {
      q.textContent = "¿Cómo se llama esta " + questionNoun(el) + "?";
      MapView.setEnabled(false);
      MapView.highlight(el.svgId, "target");
      Game.options(g, id).forEach(function (optId) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option";
        btn.setAttribute("data-id", optId);
        btn.textContent = displayName(getElement(optId));
        btn.addEventListener("click", function () { onOption(optId); });
        opts.appendChild(btn);
      });
      opts.hidden = false;
    }
  }

  function hasMoreQuestions() {
    return g.queue.length > 0 || (g.phase === "main" && g.retry.length > 0);
  }

  function showFeedback(el, result, text) {
    locked = true;
    MapView.setEnabled(false);
    recordAnswer(el.id, result.correct);
    updateHud();
    var fb = $("feedback");
    fb.className = "feedback " + (result.correct ? "ok" : "bad");
    $("feedback-text").textContent = text;
    $("btn-next").textContent = hasMoreQuestions() ? "Siguiente" : "Ver resultado";
    fb.hidden = false;
    $("btn-next").focus({ preventScroll: false });
  }

  function successText(result) {
    var t = "¡Correcto! +" + result.points + " puntos";
    if (result.streak >= 2) t += " · racha de " + result.streak + " 🔥";
    return t;
  }

  /* "¿Dónde está X?": clic en el mapa. */
  function onMapClick(chain) {
    if (locked || !g || config.kind !== "where" || !g.awaiting) return;
    var el = getElement(g.currentId);
    var correct = chain.indexOf(el.svgId) !== -1;
    var clickedSvg = groupMode ? (chain[1] || chain[0]) : chain[0];
    var clicked = getElementBySvgId(clickedSvg) || getElementBySvgId(chain[0]);
    var result = Game.answer(g, correct ? el.id : (clicked ? clicked.id : "?"));
    MapView.clearHighlights();
    MapView.highlight(el.svgId, "ok");
    var text;
    if (correct) {
      text = successText(result);
    } else {
      MapView.highlight(clickedSvg, "bad");
      text = "Has pulsado " + (clicked ? displayName(clicked) : "otra zona") +
        ". " + displayName(el) + " es la zona verde. 0 puntos, pero la repasaremos.";
      if (g.phase === "review") text = "Has pulsado " + (clicked ? displayName(clicked) : "otra zona") +
        ". " + displayName(el) + " es la zona verde.";
    }
    showFeedback(el, result, text);
  }

  /* "¿Cómo se llama esto?": elegir una de las 4 opciones. */
  function onOption(optId) {
    if (locked || !g || !g.awaiting) return;
    var el = getElement(g.currentId);
    var result = Game.answer(g, optId);
    document.querySelectorAll("#options .option").forEach(function (b) {
      b.disabled = true;
      var id = b.getAttribute("data-id");
      if (id === el.id) b.classList.add("ok");
      else if (id === optId) b.classList.add("bad");
    });
    MapView.clearHighlights();
    MapView.highlight(el.svgId, "ok");
    var text = result.correct
      ? successText(result)
      : "No era esa. Es " + displayName(el) + (g.phase === "main" ? ". La repasaremos luego." : ".");
    showFeedback(el, result, text);
  }

  /* ---------------- Fin de partida ---------------- */

  function endGame() {
    MapView.setEnabled(false);
    recordGameEnd(g.score, g.bestStreak);
    $("end-score").textContent = g.score;
    $("end-hits").textContent = g.hits + "/" + g.answered;
    $("end-streak").textContent = g.bestStreak;
    var list = $("end-missed");
    list.innerHTML = "";
    g.missed.forEach(function (id) {
      var li = document.createElement("li");
      li.textContent = displayName(getElement(id));
      list.appendChild(li);
    });
    $("end-review").hidden = g.missed.length === 0;
    $("end-perfect").hidden = g.missed.length !== 0;
    refreshMenuStats();
    show("screen-end");
  }

  function quitGame() {
    if (g && g.answered > 0 && g.phase !== "done") recordGameEnd(g.score, g.bestStreak);
    g = null;
    refreshMenuStats();
    show("screen-menu");
  }

  /* ---------------- Progreso y medallas ---------------- */

  var MEDAL_ICON = { oro: "🥇", plata: "🥈", bronce: "🥉" };
  var MEDAL_LABEL = { oro: "Oro", plata: "Plata", bronce: "Bronce" };

  function showProgress() {
    var s = loadProgress().stats;
    $("progress-summary").textContent = "Puntos totales: " + s.totalScore +
      " · Mejor racha: " + s.bestStreak + " · Partidas: " + s.gamesPlayed;
    var grid = $("medal-grid");
    grid.innerHTML = "";
    allMedals().forEach(function (m) {
      var li = document.createElement("li");
      li.className = "medal-card " + (m.medal ? "has-" + m.medal : "no-medal");

      var icon = document.createElement("span");
      icon.className = "medal-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = m.medal ? MEDAL_ICON[m.medal] : "◌";

      var info = document.createElement("span");
      info.className = "medal-info";
      var name = document.createElement("strong");
      name.textContent = displayName(m.element);
      var detail = document.createElement("span");
      detail.className = "medal-detail";
      var pct = m.pct === null ? "sin respuestas" : Math.round(m.pct * 100) + " % de aciertos";
      var label = m.medal
        ? "Medalla de " + MEDAL_LABEL[m.medal].toLowerCase()
        : "Sin medalla";
      detail.textContent = label + " · " + pct +
        (m.pending > 0 ? " · faltan " + m.pending + " de " + m.total + " por practicar" : "");
      info.appendChild(name);
      info.appendChild(detail);

      li.appendChild(icon);
      li.appendChild(info);
      grid.appendChild(li);
    });
    show("screen-progress");
  }

  /* ---------------- Arranque ---------------- */

  function init() {
    initMenu();
    MapView.init();
    MapView.onZoneClick(onMapClick);
    $("btn-next").addEventListener("click", nextQuestion);
    $("btn-quit").addEventListener("click", quitGame);
    $("btn-again").addEventListener("click", startGame);
    $("btn-end-menu").addEventListener("click", function () { show("screen-menu"); });
    $("btn-progress-back").addEventListener("click", function () { show("screen-menu"); });
    $("zoom-in").addEventListener("click", MapView.zoomIn);
    $("zoom-out").addEventListener("click", MapView.zoomOut);
    $("zoom-reset").addEventListener("click", MapView.resetZoom);
    show("screen-menu");
  }

  return { init: init };
})();
