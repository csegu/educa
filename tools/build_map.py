#!/usr/bin/env python3
"""Genera el mapa SVG de España a partir del GeoJSON de provincias.

Uso:  python tools/build_map.py

- Lee tools/source/spain-provinces.geojson (MIT, ver assets/MAP-LICENSE.md).
- Escribe assets/map.svg.
- Inyecta el SVG en index.html, entre <!-- MAP:START --> y <!-- MAP:END -->.

Estructura del SVG:
  <g id="ccaa-andalucia" class="ccaa">  <path id="prov-almeria" class="zone"/> ... </g>
  <path id="ccaa-madrid" class="zone"/>      (comunidad uniprovincial: un solo path)
  <path id="ccaa-ceuta"  class="zone"/>
"""
import json, math, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "source" / "spain-provinces.geojson"

# cod_ccaa -> slug de comunidad
CCAA = {
    "01": "andalucia", "02": "aragon", "03": "baleares", "04": "canarias",
    "05": "cantabria", "06": "castilla-la-mancha", "07": "castilla-y-leon",
    "08": "cataluna", "09": "ceuta", "10": "extremadura", "11": "galicia",
    "12": "la-rioja", "13": "madrid", "14": "melilla", "15": "murcia",
    "16": "navarra", "17": "pais-vasco", "18": "asturias", "19": "valencia",
}
# cod_prov -> slug de provincia (solo se usa en comunidades pluriprovinciales)
PROV = {
    "01": "alava", "02": "albacete", "03": "alicante", "04": "almeria", "05": "avila",
    "06": "badajoz", "08": "barcelona", "09": "burgos", "10": "caceres", "11": "cadiz",
    "12": "castellon", "13": "ciudad-real", "14": "cordoba", "15": "a-coruna",
    "16": "cuenca", "17": "girona", "18": "granada", "19": "guadalajara",
    "20": "gipuzkoa", "21": "huelva", "22": "huesca", "23": "jaen", "24": "leon",
    "25": "lleida", "27": "lugo", "29": "malaga", "32": "ourense", "34": "palencia",
    "35": "las-palmas", "36": "pontevedra", "37": "salamanca", "38": "santa-cruz-de-tenerife",
    "40": "segovia", "41": "sevilla", "42": "soria", "43": "tarragona", "44": "teruel",
    "45": "toledo", "46": "valencia", "47": "valladolid", "48": "bizkaia",
    "49": "zamora", "50": "zaragoza",
}
PALETTE = ["#f4a261", "#8ecae6", "#a7d98a", "#f2b5d4", "#ffe08a", "#c3b1e1"]

SCALE = 110.0            # px por grado de latitud (península)
LAT0 = math.radians(39.5)
LON_MIN, LAT_MAX = -11.5, 44.0
LON_MAX, LAT_MIN = 4.6, 34.3   # ventana del mapa (incluye norte de Marruecos)
STRIP_Y = 850            # y del recuadro de Canarias
BOX_H = 205
MARKER_R = 16            # radio del marcador clicable de Ceuta y Melilla
MIN_RING_AREA = 3.0      # px²: descarta islotes minúsculos
TOL = 0.5                # tolerancia Douglas-Peucker en px


def project_main(lon, lat):
    return ((lon - LON_MIN) * math.cos(LAT0) * SCALE, (LAT_MAX - lat) * SCALE)


def dp(points, tol):
    if len(points) < 4:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]; bx, by = points[b]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy) or 1e-9
        dmax, idx = 0.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / norm
            if d > dmax:
                dmax, idx = d, i
        if dmax > tol and idx > 0:
            keep[idx] = True
            stack.append((a, idx)); stack.append((idx, b))
    return [p for p, k in zip(points, keep) if k]


def dp_ring(points, tol):
    """DP para anillos cerrados: parte el anillo por el punto más lejano al primero."""
    pts = points[:-1] if points[0] == points[-1] else points
    if len(pts) < 4:
        return pts
    k = max(range(len(pts)), key=lambda i: (pts[i][0]-pts[0][0])**2 + (pts[i][1]-pts[0][1])**2)
    a = dp(pts[:k + 1], tol)
    b = dp(pts[k:] + [pts[0]], tol)
    return a[:-1] + b[:-1]


def ring_area(r):
    return abs(sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1]
                   for i in range(len(r)))) / 2


def rings_of(geom):
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    for poly in polys:
        yield poly[0]  # solo anillo exterior


def to_path(rings):
    out = []
    for r in rings:
        if len(r) < 3:
            continue
        s = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in r) + "Z"
        out.append(s.replace(".0 ", " ").replace(".0L", "L").replace(".0Z", "Z"))
    return "".join(out)


def build_rings(feature, proj, tol=TOL, min_area=MIN_RING_AREA, rel=0.0):
    rings = []
    for r in rings_of(feature["geometry"]):
        pts = [proj(lon, lat) for lon, lat in r]
        pts = dp_ring(pts, tol)
        if ring_area(pts) >= min_area:
            rings.append(pts)
    if rel and rings:
        biggest = max(ring_area(r) for r in rings)
        rings = [r for r in rings if ring_area(r) >= biggest * rel]
    if not rings:  # asegura al menos el anillo mayor
        r = max(rings_of(feature["geometry"]), key=len)
        rings = [dp_ring([proj(lon, lat) for lon, lat in r], tol)]
    return rings


def fit_projection(features, x0, y0, w, h, pad=14):
    # Solo los anillos grandes: evita que islotes lejanos (p. ej. el Peñón de
    # Vélez de la Gomera, en el GeoJSON de Ceuta) descuadren el recuadro.
    rings = [r for f in features for r in rings_of(f["geometry"])]
    biggest = max(ring_area(r) for r in rings)
    rings = [r for r in rings if ring_area(r) >= biggest * 0.05]
    lons = [p[0] for r in rings for p in r]
    lats = [p[1] for r in rings for p in r]
    lo0, lo1, la0, la1 = min(lons), max(lons), min(lats), max(lats)
    c = math.cos(math.radians((la0 + la1) / 2))
    s = min((w - 2 * pad) / ((lo1 - lo0) * c), (h - 2 * pad) / (la1 - la0))
    ox = x0 + (w - (lo1 - lo0) * c * s) / 2
    oy = y0 + (h - (la1 - la0) * s) / 2
    return lambda lon, lat: (ox + (lon - lo0) * c * s, oy + (la1 - lat) * s)


def adjacency(groups):
    """groups: slug -> set de vértices redondeados. Devuelve slug -> vecinos."""
    keys = list(groups)
    adj = {k: set() for k in keys}
    for i, a in enumerate(keys):
        for b in keys[i + 1:]:
            if len(groups[a] & groups[b]) >= 2:
                adj[a].add(b); adj[b].add(a)
    return adj


def main():
    data = json.loads(SRC.read_text(encoding="utf-8", errors="replace"))
    feats = data["features"]
    by_ccaa = {}
    for f in feats:
        by_ccaa.setdefault(CCAA[f["properties"]["cod_ccaa"]], []).append(f)
    assert len(by_ccaa) == 19, len(by_ccaa)

    # colores por comunidad (coloreado voraz sobre el grafo de vecindad)
    verts = {slug: {(round(p[0], 2), round(p[1], 2)) for f in fs
                    for r in rings_of(f["geometry"]) for p in r}
             for slug, fs in by_ccaa.items()}
    adj = adjacency(verts)
    color = {}
    for slug in sorted(adj, key=lambda k: -len(adj[k])):
        used = {color[n] for n in adj[slug] if n in color}
        color[slug] = next(i for i in range(len(PALETTE)) if i not in used)

    # recuadros: Canarias, Ceuta, Melilla
    boxes = {"canarias": (10, 430)}
    projs = {}
    for slug, (x0, w) in boxes.items():
        projs[slug] = fit_projection(by_ccaa[slug], x0, STRIP_Y, w, BOX_H)

    # países vecinos (fondo gris, no clicables)
    neigh = json.loads((ROOT / "tools" / "source" / "neighbors.geojson").read_text(encoding="utf-8"))
    land = []
    for f in neigh["features"]:
        rings = []
        for r in rings_of(f["geometry"]):
            pts = dp_ring([project_main(lon, lat) for lon, lat in r], 0.8)
            if len(pts) >= 3:
                rings.append(pts)
        land.append(f'<path d="{to_path(rings)}"/>')
    land_svg = '<g class="land">' + "".join(land) + "</g>"

    out = []
    for slug in sorted(by_ccaa):
        fs = by_ccaa[slug]
        proj = projs.get(slug, project_main)
        style = f'style="--c:{PALETTE[color[slug]]}"'
        if slug in ("ceuta", "melilla") or len(fs) == 1:
            # un solo elemento (uniprovincial o ciudad autónoma)
            if slug in ("ceuta", "melilla"):
                # ciudad autónoma: forma real + círculo mayor para poder pulsarla
                rings = build_rings(fs[0], proj, rel=0.05, min_area=0.0)
                xs = [x for r in rings for x, _ in r]; ys = [y for r in rings for _, y in r]
                cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
                out.append(f'<g id="ccaa-{slug}" class="zone marker" {style}>'
                           f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{MARKER_R}"/>'
                           f'<path d="{to_path(rings)}"/></g>')
            else:
                rings = build_rings(fs[0], proj)
                out.append(f'<path id="ccaa-{slug}" class="zone" {style} d="{to_path(rings)}"/>')
        else:
            out.append(f'<g id="ccaa-{slug}" class="ccaa" {style}>')
            for f in sorted(fs, key=lambda f: PROV[f["properties"]["cod_prov"]]):
                rings = build_rings(f, proj)
                pid = PROV[f["properties"]["cod_prov"]]
                out.append(f'<path id="prov-{pid}" class="zone" d="{to_path(rings)}"/>')
            out.append("</g>")

    frames = "".join(
        f'<rect class="frame" x="{x0}" y="{STRIP_Y}" width="{w}" height="{BOX_H}" rx="10"/>'
        for x0, w in boxes.values())
    width = round((LON_MAX - LON_MIN) * math.cos(LAT0) * SCALE)
    height = round((LAT_MAX - LAT_MIN) * SCALE)
    svg = (f'<svg id="map" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
           f'role="img" aria-label="Mapa político de España">\n'
           f'{land_svg}\n{frames}\n' + "\n".join(out) + "\n</svg>")
    (ROOT / "assets" / "map.svg").write_text(svg, encoding="utf-8")

    idx = ROOT / "index.html"
    if idx.exists():
        html = idx.read_text(encoding="utf-8")
        new = re.sub(r"<!-- MAP:START -->.*?<!-- MAP:END -->",
                     lambda m: f"<!-- MAP:START -->\n{svg}\n<!-- MAP:END -->", html, flags=re.S)
        idx.write_text(new, encoding="utf-8")
        print("index.html actualizado")
    n_zone = svg.count('class="zone"')
    print(f"SVG: {len(svg)/1024:.0f} KB, {n_zone} zonas, "
          f"{svg.count('class=\"ccaa\"')} grupos de comunidad")


if __name__ == "__main__":
    sys.exit(main())
