#!/usr/bin/env python3
"""Genera el mapa SVG del relieve de España.

Uso:  python tools/build_relief_map.py

- Reutiliza la proyección, el GeoJSON de provincias y los países vecinos de
  tools/build_map.py (mismas coordenadas: el mapa del relieve encaja con el político).
- Lee los límites geográficos de las imágenes en tools/source/relief.json
  (los escribe tools/crop_relief.py).
- Escribe assets/relief.svg.
- Inyecta el SVG en index.html, entre <!-- RELIEF-MAP:START --> y
  <!-- RELIEF-MAP:END -->. Si el bloque no existe, lo crea justo después de
  <!-- MAP:END -->.

Estructura del SVG (#map-relieve):
  <defs>                   recortes: tierra de la península y de Canarias
  <g class="relief-base">  imagen de relieve de la península, recortada a la tierra
  <rect class="frame">     recuadro de Canarias
  <g class="relief-base">  imagen de relieve de Canarias, recortada a las islas
  <g class="relief-zones"> siluetas pulsables (sistemas, submesetas y depresiones)
  <g class="relief-points"> picos: <g class="point"> con círculo .hit invisible y punto .dot
  <g class="outlines">     contornos de las comunidades, atenuados, sin id, no pulsables
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import build_map as bm  # noqa: E402

ROOT = bm.ROOT
CFG = ROOT / "tools" / "source" / "relief.json"
NEIGHBORS = ROOT / "tools" / "source" / "neighbors.geojson"
CANARIAS_BOX = (10, 430)   # x0, ancho del recuadro (igual que build_map.py)
OUTLINE_TOL = 0.5
CLIP_TOL = 0.8
START, END = "<!-- RELIEF-MAP:START -->", "<!-- RELIEF-MAP:END -->"


def pip(pt, ring):
    """Punto dentro de un anillo (par-impar)."""
    x, y = pt
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


class Province:
    def __init__(self, slug, rings):
        self.slug = slug
        self.rings = rings
        xs = [x for r in rings for x, _ in r]
        ys = [y for r in rings for _, y in r]
        self.bbox = (min(xs), min(ys), max(xs), max(ys))

    def contains(self, pt):
        x0, y0, x1, y1 = self.bbox
        if not (x0 <= pt[0] <= x1 and y0 <= pt[1] <= y1):
            return False
        return any(pip(pt, r) for r in self.rings)


def outline_paths(provinces, eps=1.5):
    """Tramos del contorno de las comunidades, en coordenadas del mapa.

    Los vértices de las provincias vecinas no coinciden, así que no se pueden
    emparejar aristas. En su lugar, cada arista se clasifica mirando qué hay
    justo al otro lado: otra provincia de la misma comunidad -> es interior y
    se descarta; otra comunidad -> frontera, se dibuja una sola vez (la dibuja
    la de nombre menor); nada -> costa o frontera con otro país, se dibuja.
    """
    paths = []
    for prov in provinces:
        for ring in prov.rings:
            n = len(ring)
            keep = []
            for i in range(n):
                a, b = ring[i], ring[(i + 1) % n]
                dx, dy = b[0] - a[0], b[1] - a[1]
                norm = (dx * dx + dy * dy) ** 0.5
                if norm == 0:
                    keep.append(False)
                    continue
                mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                nx, ny = -dy / norm * eps, dx / norm * eps
                p1, p2 = (mx + nx, my + ny), (mx - nx, my - ny)
                # el lado de fuera es el que no está dentro de esta provincia
                q = p2 if pip(p1, ring) else p1
                other = next((o for o in provinces
                              if o is not prov and o.contains(q)), None)
                if other is None:
                    keep.append(True)
                elif other.slug == prov.slug:
                    keep.append(False)
                else:
                    keep.append(prov.slug < other.slug)
            if all(keep):
                paths.append((ring, True))
                continue
            if not any(keep):
                continue
            # tramos consecutivos de aristas conservadas (el anillo es circular)
            start = next(i for i in range(n) if not keep[i])
            run = []
            for k in range(1, n + 1):
                i = (start + k) % n
                if keep[i]:
                    if not run:
                        run = [ring[i]]
                    run.append(ring[(i + 1) % n])
                elif run:
                    paths.append((run, False))
                    run = []
            if run:
                paths.append((run, False))
    return paths


def path_d(pts, closed):
    if closed:
        return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z"
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts)


def chaikin(poly, iterations=2):
    """Suaviza un polígono cerrado (corta esquinas) para que las siluetas
    aproximadas no parezcan dibujadas con regla."""
    pts = [tuple(p) for p in poly]
    for _ in range(iterations):
        out = []
        for i, (x0, y0) in enumerate(pts):
            x1, y1 = pts[(i + 1) % len(pts)]
            out.append((0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1))
            out.append((0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1))
        pts = out
    return pts


def zone_paths(zones):
    """<path class="zone"> por cada silueta de relief.json (lon/lat -> mapa)."""
    out = []

    def area(poly):
        return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]))) / 2

    # De mayor a menor área: las zonas pequeñas quedan dibujadas encima, así que
    # el hover y el clic nativos coinciden con "gana la de menor área".
    for zid, poly in sorted(zones.items(), key=lambda kv: -area(kv[1])):
        pts = [bm.project_main(lon, lat) for lon, lat in chaikin(poly)]
        out.append(f'<path id="{zid}" class="zone" d="{tidy(path_d(pts, True))}"/>')
    return out


HIT_R = 42    # radio (unidades del mapa) del círculo invisible de pulsación (~44 px de diámetro en 768 px)
DOT_R = 6     # radio del punto visible


def point_groups(points, cproj):
    """<g class="point"> por pico: punto visible + círculo invisible más grande."""
    out = []
    for pid, info in points.items():
        lon, lat = info["lonlat"]
        x, y = (cproj if info.get("frame") == "canarias" else bm.project_main)(lon, lat)
        out.append(f'<g id="{pid}" class="point"><circle class="hit" cx="{x:.1f}" cy="{y:.1f}" r="{HIT_R}"/>'
                   f'<circle class="dot" cx="{x:.1f}" cy="{y:.1f}" r="{DOT_R}"/></g>')
    return out


def tidy(d):
    return d.replace(".0 ", " ").replace(".0L", "L").replace(".0Z", "Z").replace(".0M", "M")


def clip_paths(features, proj, tol=CLIP_TOL):
    out = []
    for f in features:
        rings = bm.build_rings(f, proj, tol=tol, min_area=1.0)
        d = bm.to_path(rings)
        if d:
            out.append(f'<path d="{d}"/>')
    return out


def build(image_prefix, hidden):
    full_cfg = json.loads(CFG.read_text(encoding="utf-8"))
    cfg = full_cfg["images"]
    zones = zone_paths(full_cfg.get("zones", {}))
    data = json.loads(bm.SRC.read_text(encoding="utf-8", errors="replace"))
    feats = data["features"]
    neigh = json.loads(NEIGHBORS.read_text(encoding="utf-8"))["features"]
    canarias = [f for f in feats if bm.CCAA[f["properties"]["cod_ccaa"]] == "canarias"]
    main_feats = [f for f in feats if f not in canarias]

    width = round((bm.LON_MAX - bm.LON_MIN) * __import__("math").cos(bm.LAT0) * bm.SCALE)
    height = round((bm.LAT_MAX - bm.LAT_MIN) * bm.SCALE)

    # --- Península: imagen cubriendo toda la ventana del mapa ---
    pen = cfg["peninsula"]
    x0, y0 = bm.project_main(pen["lon"][0], pen["lat"][1])
    x1, y1 = bm.project_main(pen["lon"][1], pen["lat"][0])
    land_clip = clip_paths(main_feats, bm.project_main)
    for f in neigh:
        rings = []
        for r in bm.rings_of(f["geometry"]):
            pts = bm.dp_ring([bm.project_main(lon, lat) for lon, lat in r], CLIP_TOL)
            if len(pts) >= 3:
                rings.append(pts)
        d = bm.to_path(rings)
        if d:
            land_clip.append(f'<path d="{d}"/>')

    # --- Canarias: recuadro y proyección igual que el mapa político ---
    cx0, cw = CANARIAS_BOX
    cproj = bm.fit_projection(canarias, cx0, bm.STRIP_Y, cw, bm.BOX_H)
    can = cfg["canarias"]
    ax, ay = cproj(can["lon"][0], can["lat"][1])
    bx, by = cproj(can["lon"][1], can["lat"][0])
    can_clip = clip_paths(canarias, cproj, tol=0.3)
    points = point_groups(full_cfg.get("points", {}), cproj)

    # --- Contornos de las comunidades ---
    def provinces_of(features, proj):
        out = []
        for f in features:
            rings = bm.build_rings(f, proj, tol=OUTLINE_TOL, min_area=1.0)
            out.append(Province(bm.CCAA[f["properties"]["cod_ccaa"]], rings))
        return out

    outline = []
    for provs in (provinces_of(main_feats, bm.project_main), provinces_of(canarias, cproj)):
        for pts, closed in outline_paths(provs):
            if len(pts) >= 2:
                outline.append(tidy(path_d(pts, closed)))

    hid = " hidden" if hidden else ""
    svg = (
        f'<svg id="map-relieve" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'role="img" aria-label="Mapa de relieve de España"{hid}>\n'
        f'<defs>\n'
        f'<clipPath id="relief-clip-land">{"".join(land_clip)}</clipPath>\n'
        f'<clipPath id="relief-clip-canarias">{"".join(can_clip)}</clipPath>\n'
        f'</defs>\n'
        f'<g class="relief-base" clip-path="url(#relief-clip-land)">'
        f'<image class="relief-img" href="{image_prefix}{pen["file"]}" x="{x0:.1f}" y="{y0:.1f}" '
        f'width="{x1 - x0:.1f}" height="{y1 - y0:.1f}" preserveAspectRatio="none"/></g>\n'
        f'<rect class="frame" x="{cx0}" y="{bm.STRIP_Y}" width="{cw}" height="{bm.BOX_H}" rx="10"/>\n'
        f'<g class="relief-base" clip-path="url(#relief-clip-canarias)">'
        f'<image class="relief-img" href="{image_prefix}{can["file"]}" x="{ax:.1f}" y="{ay:.1f}" '
        f'width="{bx - ax:.1f}" height="{by - ay:.1f}" preserveAspectRatio="none"/></g>\n'
        f'<g class="relief-zones">{"".join(zones)}</g>\n'
        f'<g class="relief-points">{"".join(points)}</g>\n'
        f'<g class="outlines"><path d="{"".join(outline)}"/></g>\n'
        f'</svg>'
    )
    return svg


def preview_html():
    """Página de revisión (tools/relief-preview.html): muestra el mapa del
    relieve con las siluetas coloreadas y el nombre al pasar el ratón. Se abre
    con doble clic (file://). Es una ayuda para revisar las siluetas, no forma
    parte de la app."""
    names = {}
    src = (ROOT / "data" / "relief.js").read_text(encoding="utf-8")
    for line in src.splitlines():
        m = re.match(r"\s*(?:sistema|llanura|pico)\((.*)\),?\s*$", line)
        if m:
            q = re.findall(r'"([^"]*)"', m.group(1))
            names[q[0]] = q[-1]
    svg = build("../assets/", hidden=False)
    colors = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#008080",
              "#9a6324", "#800000", "#808000", "#000075", "#f032e6", "#469990"]
    css = "".join(f'#{zid}{{fill:{colors[i % len(colors)]};fill-opacity:.35;stroke:{colors[i % len(colors)]};stroke-width:1.5}}'
                  for i, zid in enumerate(z for z in names if not z.startswith("pico-")))
    return f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vista previa del relieve</title>
<link rel="stylesheet" href="../css/styles.css">
<style>
body {{ margin: 0; padding: 12px; background: #cfe6f5; font-family: sans-serif; }}
#map-relieve {{ max-height: none; }}
.relief-zones .zone:hover {{ fill-opacity: .6; }}
#label {{ position: sticky; top: 0; font-weight: 700; padding: 6px 10px; background: #fff; border-radius: 8px; margin-bottom: 8px; }}
{css}
</style></head><body>
<div id="label">Pasa el ratón por una zona para ver su nombre (generada por tools/build_relief_map.py)</div>
{svg}
<script>
var NAMES = {json.dumps(names, ensure_ascii=False)};
document.querySelectorAll(".relief-zones .zone, .relief-points .point").forEach(function (n) {{
  n.addEventListener("mouseover", function () {{ document.getElementById("label").textContent = NAMES[n.id] || n.id; }});
}});
</script>
</body></html>
"""


def main():
    (ROOT / "assets" / "relief.svg").write_text(build("", hidden=False), encoding="utf-8")

    block = f"{START}\n{build('assets/', hidden=True)}\n{END}"
    (ROOT / "tools" / "relief-preview.html").write_text(preview_html(), encoding="utf-8")
    idx = ROOT / "index.html"
    html = idx.read_text(encoding="utf-8")
    if START in html:
        html = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda m: block, html, flags=re.S)
    else:
        html = html.replace("<!-- MAP:END -->", "<!-- MAP:END -->\n" + block, 1)
    idx.write_text(html, encoding="utf-8")
    svg = (ROOT / "assets" / "relief.svg").read_text(encoding="utf-8")
    print(f"index.html actualizado; assets/relief.svg: {len(svg) / 1024:.0f} KB")


if __name__ == "__main__":
    sys.exit(main())
