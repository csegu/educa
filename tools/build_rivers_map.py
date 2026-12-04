#!/usr/bin/env python3
"""Genera el mapa SVG de los ríos de España (SPEC 03).

Uso:  python tools/build_rivers_map.py

- Reutiliza la proyección (project_main), el GeoJSON de provincias y los
  contornos de comunidades de tools/build_map.py y tools/build_relief_map.py, y
  la imagen de relieve de la península (assets/relief.jpg), de modo que los
  ríos encajan con los otros dos mapas.
- Lee los trazos de tools/source/rivers.geojson (Natural Earth) y la
  configuración por río de tools/source/rivers.json:
    "ne_names": nombres de Natural Earth cuyos tramos se unen en un único trazo;
    "simplify": tolerancia de simplificación, en grados de lon/lat (0,01° ~ 1 km);
    "extend":   [lon, lat] opcional: prolonga el trazo hasta la desembocadura
                cuando Natural Earth lo corta antes del mar (se une al extremo
                más cercano);
    "coords":   trazo a mano [[lon, lat], ...] para los ríos que no vienen en
                Natural Earth (Júcar y Segura); se suaviza con Chaikin.
- Escribe assets/rivers.svg.
- Inyecta el SVG en index.html, entre <!-- RIVERS-MAP:START --> y
  <!-- RIVERS-MAP:END -->. Si el bloque no existe, lo crea justo después de
  <!-- RELIEF-MAP:END -->.
- Regenerar no cambia el resultado (es determinista).

Estructura del SVG (#map-rios), solo península (sin Canarias ni Baleares):
  <defs>                    recorte: tierra de la península y países vecinos
  <g class="relief-base">   imagen de relieve de la península, recortada a la tierra
  <g class="river-lines">   <g class="river" id="rio-..."> con <path class="line">
                            visible y <path class="hit"> invisible, ancho, encima
  <g class="outlines">      contornos de las comunidades, atenuados, sin id, no pulsables
"""
import json
import math
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import build_map as bm  # noqa: E402
import build_relief_map as brm  # noqa: E402

ROOT = bm.ROOT
SRC_GEO = ROOT / "tools" / "source" / "rivers.geojson"
SRC_CFG = ROOT / "tools" / "source" / "rivers.json"
START, END = "<!-- RIVERS-MAP:START -->", "<!-- RIVERS-MAP:END -->"
AFTER = "<!-- RELIEF-MAP:END -->"

# Ventana del mapa de ríos (solo península): recorta el océano y el recuadro de Canarias.
VIEW_LON = (-10.2, 3.8)
VIEW_LAT_MIN = 35.6
JOIN_TOL = 0.03          # grados: tramos cuyos extremos distan menos se unen
LINE_W = 3.2             # grosor del trazo visible (unidades del mapa)
HIT_W = 80               # grosor del trazo invisible: ~52 px en pantalla a 768 px de ancho


def chain(lines):
    """Une tramos [(lon, lat), ...] en un único trazo abierto por proximidad de extremos."""
    pieces = [list(l) for l in lines if len(l) >= 2]
    if not pieces:
        return []
    pieces.sort(key=len, reverse=True)
    cur = pieces.pop(0)
    changed = True
    while pieces and changed:
        changed = False
        for p in list(pieces):
            for cand, where in ((p, "end"), (p[::-1], "end"), (p, "start"), (p[::-1], "start")):
                if where == "end" and math.dist(cur[-1], cand[0]) < JOIN_TOL:
                    cur = cur + cand[1:]
                elif where == "start" and math.dist(cur[0], cand[-1]) < JOIN_TOL:
                    cur = cand[:-1] + cur
                else:
                    continue
                pieces.remove(p)
                changed = True
                break
    if pieces:
        raise SystemExit(f"No se pueden unir {len(pieces)} tramo(s) en un único trazo")
    return cur


def chaikin_open(pts, iterations=2):
    """Suaviza un trazo abierto conservando los extremos."""
    pts = [tuple(p) for p in pts]
    for _ in range(iterations):
        out = [pts[0]]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            out.append((0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1))
            out.append((0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1))
        out.append(pts[-1])
        pts = out
    return pts


def river_trace(rid, cfg, features):
    """Trazo (lon/lat) del río: tramos de Natural Earth unidos, o 'coords' a mano."""
    if cfg.get("coords"):
        return chaikin_open(cfg["coords"])
    lines = []
    for f in features:
        p = f["properties"]
        if p["id"] == rid and p["name"] in cfg["ne_names"]:
            g = f["geometry"]
            lines.extend(g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]])
    if not lines:
        raise SystemExit(f"{rid}: sin tramos en rivers.geojson ni 'coords' en rivers.json")
    trace = bm.dp(chain(lines), cfg.get("simplify", 0.01))
    if cfg.get("extend"):
        end = tuple(cfg["extend"])
        if math.dist(trace[0], end) < math.dist(trace[-1], end):
            trace = [end] + trace
        else:
            trace = trace + [end]
    return trace


def river_groups():
    """<g class="river"> por río, en el orden de rivers.json."""
    cfg = json.loads(SRC_CFG.read_text(encoding="utf-8"))
    feats = json.loads(SRC_GEO.read_text(encoding="utf-8"))["features"]
    out = []
    for rid, rc in cfg.items():
        pts = [bm.project_main(lon, lat) for lon, lat in river_trace(rid, rc, feats)]
        d = brm.tidy(brm.path_d(pts, False))
        out.append(
            f'<g id="{rid}" class="river">'
            f'<path class="line" d="{d}" fill="none" stroke="#1565c0" stroke-width="{LINE_W}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path class="hit" d="{d}" fill="none" stroke="transparent" stroke-width="{HIT_W}" '
            f'stroke-linecap="round" stroke-linejoin="round"/></g>'
        )
    return out


def build(image_prefix, hidden):
    relief = json.loads(brm.CFG.read_text(encoding="utf-8"))["images"]["peninsula"]
    data = json.loads(bm.SRC.read_text(encoding="utf-8", errors="replace"))["features"]
    neigh = json.loads(brm.NEIGHBORS.read_text(encoding="utf-8"))["features"]
    # Solo península (con Ceuta y Melilla): sin Canarias ni Baleares.
    main_feats = [f for f in data if bm.CCAA[f["properties"]["cod_ccaa"]] not in ("canarias", "baleares")]

    x0 = bm.project_main(VIEW_LON[0], 0)[0]
    x1 = bm.project_main(VIEW_LON[1], 0)[0]
    y1 = bm.project_main(0, VIEW_LAT_MIN)[1]
    vb = (round(x0), 0, round(x1 - x0), round(y1))

    # --- Imagen de relieve de la península, recortada a la tierra ---
    ix0, iy0 = bm.project_main(relief["lon"][0], relief["lat"][1])
    ix1, iy1 = bm.project_main(relief["lon"][1], relief["lat"][0])
    land_clip = brm.clip_paths(main_feats, bm.project_main)
    for f in neigh:
        rings = []
        for r in bm.rings_of(f["geometry"]):
            pts = bm.dp_ring([bm.project_main(lon, lat) for lon, lat in r], brm.CLIP_TOL)
            if len(pts) >= 3:
                rings.append(pts)
        d = bm.to_path(rings)
        if d:
            land_clip.append(f'<path d="{d}"/>')

    # --- Contornos de las comunidades (atenuados y no pulsables) ---
    provs = []
    for f in main_feats:
        rings = bm.build_rings(f, bm.project_main, tol=brm.OUTLINE_TOL, min_area=1.0)
        provs.append(brm.Province(bm.CCAA[f["properties"]["cod_ccaa"]], rings))
    outline = []
    for pts, closed in brm.outline_paths(provs):
        if len(pts) >= 2:
            outline.append(brm.tidy(brm.path_d(pts, closed)))

    hid = " hidden" if hidden else ""
    return (
        f'<svg id="map-rios" xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}" '
        f'role="img" aria-label="Mapa de los ríos de España"{hid}>\n'
        f'<defs>\n'
        f'<clipPath id="rivers-clip-land">{"".join(land_clip)}</clipPath>\n'
        f'</defs>\n'
        f'<g class="relief-base" clip-path="url(#rivers-clip-land)">'
        f'<image class="relief-img" href="{image_prefix}{relief["file"]}" x="{ix0:.1f}" y="{iy0:.1f}" '
        f'width="{ix1 - ix0:.1f}" height="{iy1 - iy0:.1f}" preserveAspectRatio="none"/></g>\n'
        f'<g class="outlines"><path d="{"".join(outline)}" fill="none" stroke="#2b2b2b" '
        f'stroke-opacity="0.4" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/></g>\n'
        f'<g class="river-lines">{"".join(river_groups())}</g>\n'
        f'</svg>'
    )


def main():
    (ROOT / "assets" / "rivers.svg").write_text(build("", hidden=False), encoding="utf-8")

    block = f"{START}\n{build('assets/', hidden=True)}\n{END}"
    idx = ROOT / "index.html"
    html = idx.read_text(encoding="utf-8")
    if START in html:
        html = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda m: block, html, flags=re.S)
    else:
        html = html.replace(AFTER, AFTER + "\n" + block, 1)
    idx.write_text(html, encoding="utf-8")
    svg = (ROOT / "assets" / "rivers.svg").read_text(encoding="utf-8")
    print(f"index.html actualizado; assets/rivers.svg: {len(svg) / 1024:.0f} KB")


if __name__ == "__main__":
    sys.exit(main())
