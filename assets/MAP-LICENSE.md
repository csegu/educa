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
