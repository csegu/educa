/* Interacción con el mapa SVG incrustado en index.html.
 *
 *   MapView.setMap(mapId)              mapa activo: "map" (político) | "map-relieve" | "map-rios"
 *   MapView.highlight(svgId, estado)   estado: "ok" | "bad" | "target"
 *   MapView.clearHighlights()
 *   MapView.onZoneClick(cb)            cb(cadena) con cadena = [idDelPath, idDeLaComunidad?]
 *   MapView.setQuestionLevel("ccaa"|"prov")   cómo se dibujan los bordes y el hover
 *   MapView.setEnabled(bool)           activa/desactiva los clics
 *   MapView.zoomIn() / zoomOut() / resetZoom()
 *
 * El clic devuelve la cadena [provincia, comunidad]: el juego decide si acierta
 * comprobando si contiene el svgId pedido.
 *
 * En el mapa del relieve la cadena lleva todos los elementos bajo el clic: primero
 * los picos (<g class="point">) y luego las zonas, de menor a mayor área. El primero
 * es el "pulsado"; si la pregunta es por cualquiera de ellos, se acierta.
 *
 * En el mapa de ríos la cadena lleva los ríos (<g class="river">) cuyo trazo de
 * pulsación (.hit) queda bajo el clic, del más corto al más largo: el primero es
 * el "pulsado". Un río se resalta con un trazo grueso de color sobre otro negro.
 */
var MapView = (function () {
  var MAP_IDS = ["map", "map-relieve", "map-rios"];
  var maps = {};            // id -> { svg, FULL, view }
  var cur = null;           // mapa activo
  var svg = null;           // svg activo
  var clickCb = null;
  var enabled = false;
  var FULL = null;          // viewBox completo {x, y, w, h} del mapa activo
  var view = null;          // viewBox actual del mapa activo
  var MAX_ZOOM = 6;
  var dragging = false, dragMoved = false, startPt = null, startView = null;
  var areaCache = typeof WeakMap === "function" ? new WeakMap() : null;

  /* Área (shoelace) de un <path> de un solo anillo, en unidades del mapa. */
  function pathArea(node) {
    if (areaCache && areaCache.has(node)) return areaCache.get(node);
    var nums = (node.getAttribute("d") || "").match(/-?\d+(?:\.\d+)?/g) || [];
    var a = 0, n = Math.floor(nums.length / 2);
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      a += nums[2 * i] * nums[2 * j + 1] - nums[2 * j] * nums[2 * i + 1];
    }
    a = Math.abs(a) / 2;
    if (areaCache) areaCache.set(node, a);
    return a;
  }

  /* Elementos bajo una pulsación en el mapa del relieve, del más específico al
   * más general: primero los picos y luego las zonas, de menor a mayor área.
   * El primero es "lo pulsado" (el que se marca como fallo si no era el pedido);
   * pero cualquiera de ellos se da por acertado si es el que se preguntaba, porque
   * la zona mayor también abarca ese punto. */
  function reliefChain(ev) {
    var stack = document.elementsFromPoint(ev.clientX, ev.clientY);
    var points = [], zones = [];
    for (var i = 0; i < stack.length; i++) {
      var n = stack[i];
      if (!svg.contains(n)) continue;
      var pt = n.closest ? n.closest(".point") : null;
      if (pt) {
        if (points.indexOf(pt.id) === -1) points.push(pt.id);
      } else if (n.classList && n.classList.contains("zone") && n.tagName.toLowerCase() === "path") {
        zones.push({ id: n.id, area: pathArea(n) });
      }
    }
    zones.sort(function (a, b) { return a.area - b.area; });
    return points.concat(zones.map(function (z) { return z.id; }));
  }

  /* Longitud del trazo visible de un río, en unidades del mapa (con caché). */
  function riverLength(node) {
    if (areaCache && areaCache.has(node)) return areaCache.get(node);
    var line = node.querySelector(".line");
    var len = line && line.getTotalLength ? line.getTotalLength() : Infinity;
    if (areaCache) areaCache.set(node, len);
    return len;
  }

  /* Ríos bajo una pulsación en el mapa de ríos, del más corto al más largo: si
   * el clic cae en dos ríos (cruces, desembocaduras próximas), gana el más corto. */
  function riverChain(ev) {
    var stack = document.elementsFromPoint(ev.clientX, ev.clientY);
    var rivers = [];
    for (var i = 0; i < stack.length; i++) {
      var n = stack[i];
      if (!svg.contains(n)) continue;
      var r = n.closest ? n.closest(".river") : null;
      if (r && rivers.indexOf(r) === -1) rivers.push(r);
    }
    rivers.sort(function (a, b) { return riverLength(a) - riverLength(b); });
    return rivers.map(function (r) { return r.id; });
  }

  function bind(el) {
    var state = { svg: el };
    var vb = el.viewBox.baseVal;
    state.FULL = { x: vb.x, y: vb.y, w: vb.width, h: vb.height };
    state.view = { x: vb.x, y: vb.y, w: vb.width, h: vb.height };
    maps[el.id] = state;

    el.addEventListener("click", function (ev) {
      if (dragMoved) { dragMoved = false; return; }
      if (!enabled || !clickCb || el !== svg) return;
      if (el.id === "map-relieve") {
        var chain = reliefChain(ev);
        if (chain.length) clickCb(chain);
        return;
      }
      if (el.id === "map-rios") {
        var rivers = riverChain(ev);
        if (rivers.length) clickCb(rivers);
        return;
      }
      var zone = ev.target.closest ? ev.target.closest(".zone") : null;
      if (!zone) return;
      var chain = [zone.id];
      var parent = zone.parentNode;
      if (parent && parent.classList && parent.classList.contains("ccaa")) chain.push(parent.id);
      clickCb(chain);
    });

    el.addEventListener("pointerdown", function (ev) {
      if (el !== svg) return;
      dragMoved = false;
      if (!isZoomed()) return;
      dragging = true;
      startPt = { x: ev.clientX, y: ev.clientY };
      startView = { x: view.x, y: view.y };
    });
    el.addEventListener("pointermove", function (ev) {
      if (!dragging || el !== svg) return;
      var dx = ev.clientX - startPt.x, dy = ev.clientY - startPt.y;
      if (!dragMoved && Math.hypot(dx, dy) < 8) return;
      dragMoved = true;
      var rect = svg.getBoundingClientRect();
      var k = view.w / rect.width;
      view.x = startView.x - dx * k;
      view.y = startView.y - dy * k;
      clamp(); apply();
    });
    function endDrag() { dragging = false; }
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("pointerleave", endDrag);

    el.addEventListener("wheel", function (ev) {
      if (el !== svg) return;
      ev.preventDefault();
      zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, ev.clientX, ev.clientY);
    }, { passive: false });
  }

  /* Elige el mapa activo y esconde los demás. */
  function setMap(id) {
    if (!maps[id]) return false;
    cur = maps[id];
    svg = cur.svg;
    FULL = cur.FULL;
    view = cur.view;
    MAP_IDS.forEach(function (mid) {
      if (!maps[mid]) return;
      /* Los <svg> no tienen la propiedad .hidden: se usa el atributo. */
      if (mid === id) maps[mid].svg.removeAttribute("hidden");
      else maps[mid].svg.setAttribute("hidden", "");
    });
    svg.classList.toggle("clickable", enabled);
    updatePointSizes();
    return true;
  }

  function init() {
    MAP_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) bind(el);
    });
    window.addEventListener("resize", updatePointSizes);
    if (typeof ResizeObserver === "function" && document.getElementById("map-wrap")) {
      new ResizeObserver(updatePointSizes).observe(document.getElementById("map-wrap"));
    }
    return setMap("map");
  }

  /* Píxeles de pantalla por unidad del mapa (el SVG se ajusta a lo más estrecho). */
  function unitScale() {
    if (!svg) return 1;
    var r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return 0;
    return Math.min(r.width / view.w, r.height / view.h);
  }

  /* Picos: el círculo invisible de pulsación mide al menos HIT_PX de diámetro en
   * pantalla (las unidades del mapa se encogen con la pantalla y con el zoom),
   * y el punto visible no baja de DOT_PX de radio. */
  var HIT_PX = 46, HIT_MIN = 42, DOT_PX = 4, DOT_MIN = 6;
  var RIVER_HIT_MIN = 30;   // grosor mínimo (unidades del mapa) del trazo de pulsación de un río
  function updatePointSizes() {
    var rv = maps["map-rios"];
    if (rv && !rv.svg.hasAttribute("hidden")) {
      var kr = unitScale();
      if (!kr) return;
      /* Ríos: el trazo invisible de pulsación mide al menos HIT_PX de ancho en pantalla. */
      rv.svg.querySelectorAll(".river .hit").forEach(function (p) {
        p.setAttribute("stroke-width", Math.max(RIVER_HIT_MIN, HIT_PX / kr).toFixed(1));
      });
      return;
    }
    var m = maps["map-relieve"];
    if (!m || m.svg.hasAttribute("hidden")) return;
    var k = unitScale();
    if (!k) return;
    m.svg.querySelectorAll(".point .hit").forEach(function (c) {
      c.setAttribute("r", Math.max(HIT_MIN, HIT_PX / 2 / k).toFixed(1));
    });
    m.svg.querySelectorAll(".point .dot").forEach(function (c) {
      c.setAttribute("r", Math.max(DOT_MIN, DOT_PX / k).toFixed(1));
    });
  }

  function isZoomed() { return view.w < FULL.w - 1; }

  function clamp() {
    view.x = Math.max(FULL.x, Math.min(FULL.x + FULL.w - view.w, view.x));
    view.y = Math.max(FULL.y, Math.min(FULL.y + FULL.h - view.h, view.y));
  }

  function apply() {
    svg.setAttribute("viewBox", [view.x, view.y, view.w, view.h].join(" "));
    svg.classList.toggle("zoomed", isZoomed());
    updatePointSizes();
  }

  function zoomAt(factor, clientX, clientY) {
    var rect = svg.getBoundingClientRect();
    var fx = clientX !== undefined ? (clientX - rect.left) / rect.width : 0.5;
    var fy = clientY !== undefined ? (clientY - rect.top) / rect.height : 0.5;
    var newW = Math.max(FULL.w / MAX_ZOOM, Math.min(FULL.w, view.w / factor));
    var newH = newW * FULL.h / FULL.w;
    view.x += (view.w - newW) * fx;
    view.y += (view.h - newH) * fy;
    view.w = newW; view.h = newH;
    clamp(); apply();
  }

  function byId(id) { return document.getElementById(id); }

  /* Copia de la zona dibujada por encima de todo (así no la tapan las vecinas):
   * primero un trazo negro grueso, luego el relleno del estado encima. En una
   * comunidad con varias provincias el relleno oculta las fronteras interiores
   * y solo queda el contorno exterior. */
  function cleanClone(node) {
    var c = node.cloneNode(true);
    [c].concat([].slice.call(c.querySelectorAll("*"))).forEach(function (n) {
      n.removeAttribute("id");
      n.removeAttribute("style");
      n.removeAttribute("class");
    });
    if (node.classList.contains("marker")) c.setAttribute("class", "tl-marker");
    return c;
  }

  var SVG_NS = "http://www.w3.org/2000/svg";

  function addOutlineLayer(el, state) {
    var layer = document.createElementNS(SVG_NS, "g");
    layer.setAttribute("class", "hl-layer hl-layer-" + state +
      (svg.id === "map-relieve" ? " hl-relief" : ""));
    var stroke = document.createElementNS(SVG_NS, "g");
    stroke.setAttribute("class", "tl-stroke");
    stroke.appendChild(cleanClone(el));
    var fill = document.createElementNS(SVG_NS, "g");
    fill.setAttribute("class", "tl-fill");
    fill.appendChild(cleanClone(el));
    layer.appendChild(stroke);
    layer.appendChild(fill);
    svg.appendChild(layer);
  }

  /* Río: trazo grueso de color sobre otro negro más ancho. Los grosores se fijan
   * en línea (el CSS general de .tl-* los pisaría) y se recalculan para que se
   * vean igual con cualquier tamaño de pantalla. */
  function addRiverLayer(el, state) {
    var line = el.querySelector(".line");
    if (!line) return;
    var k = unitScale() || 1;
    var layer = document.createElementNS(SVG_NS, "g");
    layer.setAttribute("class", "hl-layer hl-layer-" + state + " hl-river");
    [["tl-stroke", 9], ["tl-fill", 5]].forEach(function (spec) {
      var g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", spec[0]);
      var p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", line.getAttribute("d"));
      p.style.strokeWidth = (spec[1] / k).toFixed(1);
      g.appendChild(p);
      layer.appendChild(g);
    });
    svg.appendChild(layer);
  }

  /* Pico: anillo (contorno negro + anillo de color) alrededor del punto. */
  function addRingLayer(el, state) {
    var dot = el.querySelector(".dot");
    if (!dot) return;
    var layer = document.createElementNS(SVG_NS, "g");
    layer.setAttribute("class", "hl-layer hl-layer-" + state + " hl-ring");
    ["ring-outer", "ring-inner"].forEach(function (cls) {
      var c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("class", cls);
      c.setAttribute("cx", dot.getAttribute("cx"));
      c.setAttribute("cy", dot.getAttribute("cy"));
      c.setAttribute("r", String(Math.max(22, 15 / (unitScale() || 1))));
      layer.appendChild(c);
    });
    svg.appendChild(layer);
  }

  return {
    init: init,
    setMap: setMap,
    onZoneClick: function (cb) { clickCb = cb; },
    setEnabled: function (v) {
      enabled = !!v;
      if (svg) svg.classList.toggle("clickable", enabled);
    },
    activeMap: function () { return svg ? svg.id : null; },
    /* Relieve: muestra u oculta los picos (solo se ven si la partida los incluye). */
    setPointsVisible: function (v) {
      var m = maps["map-relieve"];
      if (!m) return;
      m.svg.classList.toggle("no-points", !v);
      updatePointSizes();
    },
    setQuestionLevel: function (lvl) {
      if (!svg) return;
      svg.classList.toggle("q-ccaa", lvl === "ccaa");
      svg.classList.toggle("q-prov", lvl !== "ccaa");
    },
    highlight: function (svgId, state) {
      var el = byId(svgId);
      if (!el || !svg) return;
      el.classList.add("hl-" + state);
      if (el.classList.contains("point")) addRingLayer(el, state);
      else if (el.classList.contains("river")) addRiverLayer(el, state);
      else addOutlineLayer(el, state);
    },
    clearHighlights: function () {
      MAP_IDS.forEach(function (id) {
        var m = maps[id];
        if (!m) return;
        m.svg.querySelectorAll(".hl-layer").forEach(function (l) { l.remove(); });
        m.svg.querySelectorAll(".hl-ok, .hl-bad, .hl-target").forEach(function (el) {
          el.classList.remove("hl-ok", "hl-bad", "hl-target");
        });
      });
    },
    zoomIn: function () { zoomAt(1.5); },
    zoomOut: function () { zoomAt(1 / 1.5); },
    resetZoom: function () {
      if (!svg) return;
      view.x = FULL.x; view.y = FULL.y; view.w = FULL.w; view.h = FULL.h;
      apply();
    }
  };
})();
