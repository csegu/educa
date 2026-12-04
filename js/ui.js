/* Pantallas y conexión entre el motor (game.js), el mapa (map.js) y el progreso. */
var Ui = (function () {
  var config = { theme: "politico", kind: "where", level: "ccaa", mode: "quick", includePeaks: false };
  var g = null;            // partida en curso
  var locked = true;       // true mientras se muestra el feedback
  var groupMode = false;   // la pregunta actual se responde a nivel de comunidad
  var endContext = null;   // si no es null, la pantalla final es de otra área (Matemáticas)

  function $(id) { return document.getElementById(id); }

  function show(screenId) {
    document.querySelectorAll(".screen").forEach(function (s) {
      s.hidden = s.id !== screenId;
    });
    window.scrollTo(0, 0);
  }

  /* ---------------- Menú ---------------- */

  /* Pantalla a la que lleva cada área. */
  var AREA_SCREEN = { sociales: "screen-themes", matematicas: "screen-menu-math" };

  var MENU_SCREEN = { politico: "screen-menu", relieve: "screen-menu-relieve", rios: "screen-menu-rios" };

  /* Pasa a config lo que está seleccionado en el menú de un tema. */
  function syncConfig(theme) {
    config.theme = theme;
    document.querySelectorAll("#" + MENU_SCREEN[theme] + " .choice[data-group]").forEach(function (fs) {
      var sel = fs.querySelector(".opt.selected");
      if (sel) config[fs.getAttribute("data-group")] = sel.getAttribute("data-value");
    });
    if (theme === "relieve") config.level = "relieve";   // el relieve no tiene niveles
    if (theme === "rios") config.level = "rio";          // los ríos tampoco
    config.includePeaks = theme === "relieve" && $("peaks-switch").getAttribute("aria-checked") === "true";
  }

  function showMenu(theme) {
    syncConfig(theme);
    refreshMenuStats();
    show(MENU_SCREEN[theme]);
  }

  function initMenu() {
    Object.keys(MENU_SCREEN).forEach(function (theme) {
      document.querySelectorAll("#" + MENU_SCREEN[theme] + " .choice[data-group]").forEach(function (fs) {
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
    });

    // Interruptor "Incluir picos": siempre apagado al abrir la app (no se guarda)
    var sw = $("peaks-switch");
    sw.addEventListener("click", function () {
      var on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", on ? "true" : "false");
      sw.querySelector(".switch-state").textContent = on ? "Sí" : "No";
      config.includePeaks = on;
      console.debug("Configuración:", JSON.stringify(config));
    });

    document.querySelectorAll(".theme-btn[data-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () { showMenu(btn.getAttribute("data-theme")); });
    });
    document.querySelectorAll(".btn-back").forEach(function (btn) {
      btn.addEventListener("click", function () { refreshMenuStats(); show("screen-themes"); });
    });
    document.querySelectorAll(".btn-back-area").forEach(function (btn) {
      btn.addEventListener("click", function () { refreshMenuStats(); show("screen-areas"); });
    });
    document.querySelectorAll(".theme-btn[data-area]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        show(AREA_SCREEN[btn.getAttribute("data-area")]);
      });
    });
    $("btn-play").addEventListener("click", function () { syncConfig("politico"); startGame(); });
    $("btn-play-relieve").addEventListener("click", function () { syncConfig("relieve"); startGame(); });
    $("btn-play-rios").addEventListener("click", function () { syncConfig("rios"); startGame(); });
    $("btn-progress").addEventListener("click", function () { showProgress("screen-menu", "politico"); });
    $("btn-progress-relieve").addEventListener("click", function () { showProgress("screen-menu-relieve", "relieve"); });
    $("btn-progress-rios").addEventListener("click", function () { showProgress("screen-menu-rios", "rios"); });
    $("btn-progress-themes").addEventListener("click", function () { showProgress("screen-themes"); });
    refreshMenuStats();
  }

  function refreshMenuStats() {
    var s = loadProgress().stats;
    var text = s.gamesPlayed > 0
      ? "Puntos totales: " + s.totalScore + " · Mejor racha: " + s.bestStreak +
        " · Partidas: " + s.gamesPlayed
      : "¡Todavía no has jugado ninguna partida!";
    ["menu-stats", "menu-relieve-stats", "menu-rios-stats", "themes-stats", "areas-stats"].forEach(function (id) {
      $(id).textContent = text;
    });
  }

  /* ---------------- Partida ---------------- */

  function startGame() {
    g = Game.start(config);
    console.debug("Partida:", JSON.stringify(config), "preguntas:", g.total);
    MapView.setMap(THEMES[g.theme].mapId);
    MapView.setPointsVisible(g.includePeaks);
    MapView.clearHighlights();
    MapView.resetZoom();
    show("screen-play");
    nextQuestion();
  }

  /* Elementos del tema de la partida en curso. */
  function elem(id) { return Game.element(g.theme, id); }
  function elemBySvg(svgId) {
    var list = THEMES[g.theme].elements;
    for (var i = 0; i < list.length; i++) {
      if (list[i].svgId === svgId) return list[i];
    }
    return null;
  }

  /* Relieve: cómo se nombra cada tipo en las preguntas. "where" antepone el
   * tipo solo cuando el nombre no lo dice ya ("Submeseta Sur" sí lo dice). */
  var RELIEF_KIND = {
    sistema:   { where: "el sistema montañoso ", demo: "este sistema montañoso" },
    submeseta: { where: "", demo: "esta submeseta" },
    depresion: { where: "", demo: "esta depresión" },
    pico:      { where: "el pico ", demo: "este pico" }
  };

  /* Tipo antepuesto al nombre, salvo que el nombre ya lo diga ("Sistema Ibérico"). */
  function reliefPrefix(el) {
    if (/^(Sistemas?|Cordillera|Macizo|Montes|Sierra|Submeseta|Depresión)/.test(displayName(el))) return "";
    return RELIEF_KIND[el.kind].where;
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
    var el = elem(id);
    locked = false;
    MapView.clearHighlights();
    MapView.resetZoom();
    $("feedback").hidden = true;

    // ¿La pregunta se responde a nivel de comunidad (grupo) o de provincia?
    groupMode = g.theme === "politico" && (config.level === "ccaa" ||
      (config.level === "mixed" && el.levels.length === 1 && el.levels[0] === "ccaa"));
    MapView.setQuestionLevel(groupMode ? "ccaa" : "prov");

    updateHud();
    var q = $("question-text");
    var opts = $("options");
    opts.innerHTML = "";

    if (config.kind === "where") {
      q.textContent = "¿Dónde está " + (g.theme === "relieve" ? reliefPrefix(el) : g.theme === "rios" ? "el río " : "");
      var b = document.createElement("strong");
      b.textContent = displayName(el);
      q.appendChild(b);
      q.appendChild(document.createTextNode("?"));
      opts.hidden = true;
      MapView.setEnabled(true);
    } else if (config.kind === "watershed") {
      /* Ríos: se resalta el río y se elige entre las 2 vertientes (orden fijo). */
      q.textContent = "¿A qué vertiente va este río?";
      MapView.setEnabled(false);
      MapView.highlight(el.svgId, "target");
      Game.watershedOptions().forEach(function (vid) { addOption(opts, vid, vertienteLabel(vid)); });
      opts.hidden = false;
    } else {
      q.textContent = g.theme === "relieve"
        ? "¿Cómo se llama " + RELIEF_KIND[el.kind].demo + "?"
        : g.theme === "rios"
          ? "¿Cómo se llama este río?"
          : "¿Cómo se llama esta " + questionNoun(el) + "?";
      MapView.setEnabled(false);
      MapView.highlight(el.svgId, "target");
      Game.options(g, id).forEach(function (optId) {
        addOption(opts, optId, displayName(elem(optId)));
      });
      opts.hidden = false;
    }
  }

  /* Botón de respuesta: optId es el id de un elemento o, en el juego de vertiente,
   * el de una vertiente. */
  function addOption(opts, optId, label) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.setAttribute("data-id", optId);
    btn.textContent = label;
    btn.addEventListener("click", function () { onOption(optId); });
    opts.appendChild(btn);
  }

  function vertienteLabel(id) {
    for (var i = 0; i < VERTIENTES.length; i++) {
      if (VERTIENTES[i].id === id) return VERTIENTES[i].label;
    }
    return id;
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
    var el = elem(g.currentId);
    var correct = chain.indexOf(el.svgId) !== -1;
    var clickedSvg = groupMode ? (chain[1] || chain[0]) : chain[0];
    var clicked = elemBySvg(clickedSvg) || elemBySvg(chain[0]);
    var result = Game.answer(g, correct ? el.id : (clicked ? clicked.id : "?"));
    MapView.clearHighlights();
    MapView.highlight(el.svgId, "ok");
    var text;
    if (correct) {
      text = successText(result);
    } else {
      MapView.highlight(clickedSvg, "bad");
      var pressed = "Has pulsado " + (clicked ? displayName(clicked) : "otra zona") + ". ";
      var marked = g.theme === "politico"
        ? displayName(el) + " es la zona verde."
        : displayName(el) + " está marcado en verde.";
      text = pressed + marked + (g.phase === "review" ? "" : " 0 puntos, pero la repasaremos.");
    }
    showFeedback(el, result, text);
  }

  /* "¿Cómo se llama esto?": elegir una de las 4 opciones. */
  function onOption(optId) {
    if (locked || !g || !g.awaiting) return;
    var el = elem(g.currentId);
    var result = Game.answer(g, optId);
    document.querySelectorAll("#options .option").forEach(function (b) {
      b.disabled = true;
      var id = b.getAttribute("data-id");
      if (id === result.correctOption) b.classList.add("ok");
      else if (id === optId) b.classList.add("bad");
    });
    MapView.clearHighlights();
    MapView.highlight(el.svgId, "ok");
    var wrong = config.kind === "watershed"
      ? "No era esa. El río " + displayName(el) + " va a la " +
        vertienteLabel(result.correctOption).toLowerCase()
      : "No era esa. Es " + displayName(el);
    var text = result.correct
      ? successText(result)
      : wrong + (g.phase === "main" ? ". La repasaremos luego." : ".");
    showFeedback(el, result, text);
  }

  /* ---------------- Fin de partida ---------------- */

  var PERFECT_TEXT = null;   // texto original de #end-perfect (Sociales)

  /* Pantalla final genérica. Matemáticas la reutiliza con showEnd (js/math-ui.js).
   * opts: { score, hits, answered, bestStreak, missed: [texto], perfectText,
   *         onAgain, onMenu }. */
  function showEnd(opts) {
    if (PERFECT_TEXT === null) PERFECT_TEXT = $("end-perfect").textContent;
    endContext = opts.onAgain ? { again: opts.onAgain, menu: opts.onMenu } : null;
    $("end-score").textContent = opts.score;
    $("end-hits").textContent = opts.hits + "/" + opts.answered;
    $("end-streak").textContent = opts.bestStreak;
    var list = $("end-missed");
    list.innerHTML = "";
    opts.missed.forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      list.appendChild(li);
    });
    $("end-review").hidden = opts.missed.length === 0;
    $("end-perfect").textContent = opts.perfectText || PERFECT_TEXT;
    $("end-perfect").hidden = opts.missed.length !== 0;
    refreshMenuStats();
    show("screen-end");
  }

  function endGame() {
    MapView.setEnabled(false);
    recordGameEnd(g.score, g.bestStreak);
    showEnd({
      score: g.score, hits: g.hits, answered: g.answered, bestStreak: g.bestStreak,
      missed: g.missed.map(function (id) { return displayName(elem(id)); })
    });
  }

  function quitGame() {
    if (g && g.answered > 0 && g.phase !== "done") recordGameEnd(g.score, g.bestStreak);
    g = null;
    showMenu(config.theme);
  }

  /* ---------------- Progreso y medallas ---------------- */

  var MEDAL_ICON = { oro: "🥇", plata: "🥈", bronce: "🥉" };
  var MEDAL_LABEL = { oro: "Oro", plata: "Plata", bronce: "Bronce" };

  var progressFrom = "screen-themes";   // pantalla a la que vuelve "Volver"

  function medalCard(name, m, detailExtra, icon) {
    var li = document.createElement("li");
    li.className = "medal-card " + (m.medal ? "has-" + m.medal : "no-medal");

    var ic = document.createElement("span");
    ic.className = "medal-icon";
    ic.setAttribute("aria-hidden", "true");
    ic.textContent = icon || (m.medal ? MEDAL_ICON[m.medal] : "◌");

    var info = document.createElement("span");
    info.className = "medal-info";
    var strong = document.createElement("strong");
    strong.textContent = name;
    var detail = document.createElement("span");
    detail.className = "medal-detail";
    var pct = m.pct === null ? "sin respuestas" : Math.round(m.pct * 100) + " % de aciertos";
    var label = m.medal ? "Medalla de " + MEDAL_LABEL[m.medal].toLowerCase() : "Sin medalla";
    detail.textContent = label + " · " + pct +
      (m.pending > 0 ? " · faltan " + m.pending + " de " + m.total + " por practicar" : "") +
      (detailExtra || "");
    info.appendChild(strong);
    info.appendChild(detail);
    li.appendChild(ic);
    li.appendChild(info);
    return li;
  }

  /* Relieve: una medalla y el estado de cada elemento. */
  function renderReliefProgress(progress) {
    var peaks = config.includePeaks === true;
    $("relief-help").textContent = "Una sola medalla para todo el relieve: practica cada elemento al menos " +
      MEDAL_MIN_SEEN + " veces. Bronce: 60 % de aciertos · Plata: 80 % · Oro: 95 %. " +
      (peaks ? "Ahora cuentan también los picos." : "Los picos no cuentan (actívalos en el menú con «Incluir picos»).");
    var medal = computeReliefMedal(peaks, progress);
    var box = $("relief-medal");
    box.innerHTML = "";
    box.appendChild(medalCard("Relieve de España", medal, peaks ? " · con picos" : " · sin picos"));

    var grid = $("relief-grid");
    grid.innerHTML = "";
    RELIEF.forEach(function (el) {
      grid.appendChild(elementCard(el, progress, el.kind !== "pico" || peaks));
    });
  }

  /* Tarjeta con el estado de un elemento: % de aciertos e intentos que faltan.
   * counts = false: el elemento no cuenta para la medalla ahora (picos apagados). */
  function elementCard(el, progress, counts) {
    var st = progress.elements[el.id] || { seen: 0, correct: 0 };
    var state = st.seen === 0 ? "sin practicar"
      : Math.round(100 * st.correct / st.seen) + " % de aciertos (" + st.correct + "/" + st.seen + ")";
    if (st.seen > 0 && st.seen < MEDAL_MIN_SEEN) state += " · faltan " + (MEDAL_MIN_SEEN - st.seen) + " intentos";
    if (!counts) state += " · no cuenta ahora";
    var done = st.seen >= MEDAL_MIN_SEEN;
    var li = document.createElement("li");
    li.className = "medal-card" + (counts ? "" : " optional");
    var ic = document.createElement("span");
    ic.className = "medal-icon";
    ic.setAttribute("aria-hidden", "true");
    ic.textContent = st.seen === 0 ? "◌" : (done ? "●" : "◐");
    var info = document.createElement("span");
    info.className = "medal-info";
    var name = document.createElement("strong");
    name.textContent = displayName(el);
    var detail = document.createElement("span");
    detail.className = "medal-detail";
    detail.textContent = state;
    info.appendChild(name);
    info.appendChild(detail);
    li.appendChild(ic);
    li.appendChild(info);
    return li;
  }

  /* Ríos: una medalla y el estado de cada río (los tres juegos suman al mismo río). */
  function renderRiversProgress(progress) {
    $("rivers-help").textContent = "Una sola medalla para todos los ríos: practica cada río al menos " +
      MEDAL_MIN_SEEN + " veces, en cualquiera de los tres juegos. " +
      "Bronce: 60 % de aciertos · Plata: 80 % · Oro: 95 %.";
    var box = $("rivers-medal");
    box.innerHTML = "";
    box.appendChild(medalCard("Ríos de España", computeRiverMedal(progress), ""));
    var grid = $("rivers-grid");
    grid.innerHTML = "";
    RIVERS.forEach(function (el) {
      grid.appendChild(elementCard(el, progress, true));
    });
  }

  /* Matemáticas: una medalla por tabla, de la del 1 a la del 12. */
  function renderTablesProgress(progress) {
    $("tables-help").textContent = "Una medalla por tabla: practica cada operación de la tabla al menos " +
      MEDAL_MIN_SEEN + " veces. Bronce: 60 % de aciertos · Plata: 80 % · Oro: 95 %.";
    var grid = $("tables-grid");
    grid.innerHTML = "";
    allTableMedals(progress).forEach(function (m) {
      grid.appendChild(medalCard("Tabla del " + m.table, m, ""));
    });
  }

  function showProgress(from, focusTheme) {
    progressFrom = from || "screen-themes";
    var p = loadProgress();
    var s = p.stats;
    $("progress-summary").textContent = "Puntos totales: " + s.totalScore +
      " · Mejor racha: " + s.bestStreak + " · Partidas: " + s.gamesPlayed;
    var grid = $("medal-grid");
    grid.innerHTML = "";
    allMedals(p).forEach(function (m) {
      var extra = "";
      grid.appendChild(medalCard(displayName(m.element), m, extra));
    });
    renderReliefProgress(p);
    renderRiversProgress(p);
    renderTablesProgress(p);
    show("screen-progress");
    if (focusTheme === "relieve") $("progress-relieve").scrollIntoView();
    if (focusTheme === "rios") $("progress-rios").scrollIntoView();
    if (focusTheme === "tablas") $("progress-tablas").scrollIntoView();
  }

  /* ---------------- Arranque ---------------- */

  function init() {
    initMenu();
    MapView.init();
    MapView.onZoneClick(onMapClick);
    $("btn-next").addEventListener("click", nextQuestion);
    $("btn-quit").addEventListener("click", quitGame);
    $("btn-again").addEventListener("click", function () { if (endContext) endContext.again(); else startGame(); });
    $("btn-end-menu").addEventListener("click", function () { if (endContext) endContext.menu(); else showMenu(config.theme); });
    $("btn-progress-back").addEventListener("click", function () { refreshMenuStats(); show(progressFrom); });
    $("zoom-in").addEventListener("click", MapView.zoomIn);
    $("zoom-out").addEventListener("click", MapView.zoomOut);
    $("zoom-reset").addEventListener("click", MapView.resetZoom);
    show("screen-areas");
  }

  return { init: init, show: show, showEnd: showEnd, showProgress: showProgress, refreshMenuStats: refreshMenuStats };
})();
