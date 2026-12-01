/* Interacción con el mapa SVG incrustado en index.html.
 *
 *   MapView.highlight(svgId, estado)   estado: "ok" | "bad" | "target"
 *   MapView.clearHighlights()
 *   MapView.onZoneClick(cb)            cb(cadena) con cadena = [idDelPath, idDeLaComunidad?]
 *   MapView.setQuestionLevel("ccaa"|"prov")   cómo se dibujan los bordes y el hover
 *   MapView.setEnabled(bool)           activa/desactiva los clics
 *   MapView.zoomIn() / zoomOut() / resetZoom()
 *
 * El clic devuelve la cadena [provincia, comunidad]: el juego decide si acierta
 * comprobando si contiene el svgId pedido.
 */
var MapView = (function () {
  var svg = null;
  var clickCb = null;
  var enabled = false;
  var FULL = null;          // viewBox completo {x, y, w, h}
  var view = null;          // viewBox actual
  var MAX_ZOOM = 6;
  var dragging = false, dragMoved = false, startPt = null, startView = null;

  function init() {
    svg = document.getElementById("map");
    if (!svg) return false;
    var vb = svg.viewBox.baseVal;
    FULL = { x: vb.x, y: vb.y, w: vb.width, h: vb.height };
    view = { x: FULL.x, y: FULL.y, w: FULL.w, h: FULL.h };

    svg.addEventListener("click", function (ev) {
      if (dragMoved) { dragMoved = false; return; }
      if (!enabled || !clickCb) return;
      var zone = ev.target.closest ? ev.target.closest(".zone") : null;
      if (!zone) return;
      var chain = [zone.id];
      var parent = zone.parentNode;
      if (parent && parent.classList && parent.classList.contains("ccaa")) chain.push(parent.id);
      clickCb(chain);
    });

    svg.addEventListener("pointerdown", function (ev) {
      dragMoved = false;
      if (!isZoomed()) return;
      dragging = true;
      startPt = { x: ev.clientX, y: ev.clientY };
      startView = { x: view.x, y: view.y };
    });
    svg.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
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
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
    svg.addEventListener("pointerleave", endDrag);

    svg.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, ev.clientX, ev.clientY);
    }, { passive: false });
    return true;
  }

  function isZoomed() { return view.w < FULL.w - 1; }

  function clamp() {
    view.x = Math.max(FULL.x, Math.min(FULL.x + FULL.w - view.w, view.x));
    view.y = Math.max(FULL.y, Math.min(FULL.y + FULL.h - view.h, view.y));
  }

  function apply() {
    svg.setAttribute("viewBox", [view.x, view.y, view.w, view.h].join(" "));
    svg.classList.toggle("zoomed", isZoomed());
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

  function addOutlineLayer(el, state) {
    var layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    layer.setAttribute("class", "hl-layer hl-layer-" + state);
    var stroke = document.createElementNS("http://www.w3.org/2000/svg", "g");
    stroke.setAttribute("class", "tl-stroke");
    stroke.appendChild(cleanClone(el));
    var fill = document.createElementNS("http://www.w3.org/2000/svg", "g");
    fill.setAttribute("class", "tl-fill");
    fill.appendChild(cleanClone(el));
    layer.appendChild(stroke);
    layer.appendChild(fill);
    svg.appendChild(layer);
  }

  return {
    init: init,
    onZoneClick: function (cb) { clickCb = cb; },
    setEnabled: function (v) {
      enabled = !!v;
      if (svg) svg.classList.toggle("clickable", enabled);
    },
    setQuestionLevel: function (lvl) {
      if (!svg) return;
      svg.classList.toggle("q-ccaa", lvl === "ccaa");
      svg.classList.toggle("q-prov", lvl !== "ccaa");
    },
    highlight: function (svgId, state) {
      var el = byId(svgId);
      if (!el) return;
      el.classList.add("hl-" + state);
      addOutlineLayer(el, state);
    },
    clearHighlights: function () {
      if (!svg) return;
      svg.querySelectorAll(".hl-layer").forEach(function (l) { l.remove(); });
      svg.querySelectorAll(".hl-ok, .hl-bad, .hl-target").forEach(function (el) {
        el.classList.remove("hl-ok", "hl-bad", "hl-target");
      });
    },
    zoomIn: function () { zoomAt(1.5); },
    zoomOut: function () { zoomAt(1 / 1.5); },
    resetZoom: function () {
      if (!svg) return;
      view = { x: FULL.x, y: FULL.y, w: FULL.w, h: FULL.h };
      apply();
    }
  };
})();
