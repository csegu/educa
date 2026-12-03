"""Recorta el relieve de Natural Earth para la península y para Canarias.

Uso:
    python tools/crop_relief.py RUTA/NE1_HR_LC_SR.tif

Entrada: "Natural Earth I with Shaded Relief and Water" no; la versión usada es
NE1_HR_LC_SR (1:10m, 21600x10800 px, equirrectangular, 1/60 de grado por píxel,
esquina superior izquierda en lon -180, lat 90). Dominio público.

Salida:
  tools/source/relief.jpg            península (sin pérdida apreciable)
  tools/source/relief-canarias.jpg   Canarias (sin pérdida apreciable)
  assets/relief.jpg                  península optimizada
  assets/relief-canarias.jpg         Canarias optimizada
  tools/source/relief.json           límites geográficos de cada imagen (se
                                     conservan las demás claves si ya existe)

Los límites son múltiplos exactos de 1/60 de grado, así que cada imagen cubre
exactamente su ventana geográfica, sin remuestrear.
"""
import json
import sys
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parent.parent
PX_PER_DEG = 60
WINDOWS = {
    # nombre: (lon_min, lon_max, lat_min, lat_max)
    "peninsula": (-11.5, 4.6, 34.3, 44.0),   # ventana de build_map.py
    "canarias": (-18.4, -13.3, 27.5, 29.5),
}
SOURCE_QUALITY = 95
ASSET_QUALITY = 82


def box(win):
    lon0, lon1, lat0, lat1 = win
    return (round((lon0 + 180) * PX_PER_DEG), round((90 - lat1) * PX_PER_DEG),
            round((lon1 + 180) * PX_PER_DEG), round((90 - lat0) * PX_PER_DEG))


def main(path):
    im = Image.open(path)
    assert im.size == (21600, 10800), im.size
    files = {"peninsula": "relief", "canarias": "relief-canarias"}
    bounds = {}
    for name, win in WINDOWS.items():
        crop = im.crop(box(win)).convert("RGB")
        base = files[name]
        crop.save(ROOT / "tools" / "source" / f"{base}.jpg", quality=SOURCE_QUALITY)
        crop.save(ROOT / "assets" / f"{base}.jpg", quality=ASSET_QUALITY,
                  optimize=True, progressive=True)
        lon0, lon1, lat0, lat1 = win
        bounds[name] = {"file": f"{base}.jpg", "lon": [lon0, lon1], "lat": [lat0, lat1],
                        "px": list(crop.size)}
        print(name, crop.size)

    cfg_path = ROOT / "tools" / "source" / "relief.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8")) if cfg_path.exists() else {}
    cfg["images"] = bounds
    cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
