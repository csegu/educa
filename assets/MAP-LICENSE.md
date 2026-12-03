# Origen y licencia del mapa

El mapa de `assets/map.svg` (incrustado en `index.html`) **no es un SVG descargado tal cual**: se genera con `tools/build_map.py` a partir de datos geográficos de provincias.

## Fuente de los datos

- **Fichero:** `tools/source/spain-provinces.geojson`
- **Origen:** repositorio *click_that_hood* de Code for America
  <https://github.com/codeforamerica/click_that_hood> (`public/data/spain-provinces.geojson`)
- **Licencia:** MIT, Copyright (c) 2013-2021 Code for America.
  Se permite usar, copiar, modificar y distribuir con la condición de conservar este aviso de copyright y de licencia.
- El GeoJSON contiene las 52 provincias (incluidas Ceuta y Melilla) con el código de comunidad (`cod_ccaa`).

## Países vecinos (fondo gris)

- **Fichero:** `tools/source/neighbors.geojson`, extraído de *Natural Earth* 1:50m `ne_50m_admin_0_countries` (Portugal, Francia, Andorra, Marruecos y Argelia, solo anillos de la ventana del mapa).
- **Licencia:** dominio público (<https://www.naturalearthdata.com/about/terms-of-use/>).

## Qué hace el generador

1. Proyecta las coordenadas (equirrectangular corregida con la latitud 39,5°).
2. Simplifica los contornos (Douglas-Peucker, 0,5 px) y descarta islotes minúsculos.
3. Agrupa las provincias por comunidad (`<g id="ccaa-…">`); las comunidades uniprovinciales y las ciudades autónomas son un único `<path>`.
4. Coloca Canarias en un recuadro aparte. Ceuta y Melilla van en su posición real, sobre el norte de Marruecos, con un círculo marcador para poder pulsarlas.
5. Colorea cada comunidad con un color distinto del de sus vecinas.
6. Escribe `assets/map.svg` y lo inyecta en `index.html` entre `<!-- MAP:START -->` y `<!-- MAP:END -->`.

Para regenerarlo: `python tools/build_map.py`.

## Nota

Se descartó el SVG de Wikimedia Commons *Spain provinces blank.svg* (CC BY-SA 4.0) porque no trae identificadores por zona y usa recortes (`clip-path`), lo que impide hacer clic en cada provincia.

---

# Imágenes del mapa de relieve (SPEC 02)

Las imágenes de fondo del tema "Relieve" son recortes de un mismo raster, así que la península y Canarias comparten sombreado y paleta.

## Fuente

- **Producto:** *Natural Earth I with Shaded Relief* y cobertura del suelo (`NE1_HR_LC_SR`), escala 1:10m, 21600×10800 px, equirrectangular (1/60 de grado por píxel).
- **Origen:** Natural Earth, <https://www.naturalearthdata.com/downloads/10m-raster-data/10m-natural-earth-1/>
  (descarga: <https://naciscdn.org/naturalearth/10m/raster/NE1_HR_LC_SR.zip>).
- **Licencia:** dominio público (<https://www.naturalearthdata.com/about/terms-of-use/>). No exige atribución; se cita como cortesía: *Made with Natural Earth*.
- **Por qué no Wikimedia Commons:** la spec la proponía como fuente, pero Natural Earth cubre la península y Canarias con el mismo estilo, ya viene en equirrectangular (no hace falta reproyectar), tiene licencia más sencilla y ya se usa en el proyecto para los países vecinos.

## Ficheros

| Fichero | Contenido |
| --- | --- |
| `tools/source/relief.jpg` | Recorte de la península (lon −11,5 a 4,6; lat 34,3 a 44,0; 966×582 px), JPEG de calidad 95. |
| `tools/source/relief-canarias.jpg` | Recorte de Canarias (lon −18,4 a −13,3; lat 27,5 a 29,5; 306×120 px), JPEG de calidad 95. |
| `assets/relief.jpg` | Península optimizada (JPEG de calidad 82, progresivo). |
| `assets/relief-canarias.jpg` | Canarias optimizada. |
| `tools/source/relief.json` | Límites geográficos de cada imagen. |

Las dos imágenes de `assets/` pesan unos 90 KB en total (límite: 700 KB).

Para regenerar los recortes hay que descargar el zip original (200 MB, no se guarda en el repositorio) y ejecutar `python tools/crop_relief.py RUTA/NE1_HR_LC_SR.tif`. Los límites coinciden con la ventana del mapa político (`LON_MIN`, `LAT_MAX`, etc. de `build_map.py`).

## Limitaciones conocidas

- El raster no incluye mar: fuera de la costa el fondo es blanco y la costa es irregular (máscara de tierra gruesa). `build_relief_map.py` recortará la imagen con la forma real de España y de los países vecinos.
- La resolución es de unos 1,8 km por píxel; basta para ver cordilleras y mesetas, no para detalles finos.
