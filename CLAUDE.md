# CLAUDE.md

Guía para trabajar en este proyecto: un juego web estático para repasar comunidades, provincias y relieve de España. Descripción general y uso en `README.md`; especificaciones en `specs/`.

## Idioma

- Todo el texto visible de la app, la documentación, los comentarios, los commits y las specs van en **español de España con tuteo** ("pulsa", "elige"). Nunca voseo.
- El código (identificadores) está en inglés, salvo los ids de datos, que son slugs en español sin tildes (`ccaa-castilla-y-leon`).

## Restricciones técnicas (no las rompas)

- **HTML + CSS + JS puro.** Sin frameworks, sin paso de compilación, sin dependencias de ejecución.
- **`<script>` clásicos, sin módulos ES y sin `fetch`**: la app debe funcionar abriendo `index.html` con doble clic (`file://`). Por eso los SVG van incrustados en `index.html` y los datos son `.js`.
- Las funciones y objetos son globales (`Game`, `MapView`, `Ui`, `ELEMENTS`, `loadProgress`…). El orden de carga está en `index.html`: `data/spain.js`, `data/relief.js`, `js/themes.js`, `storage`, `medals`, `map`, `game`, `ui`, `main`.
- `js/game.js` **no toca el DOM ni `localStorage`**: se prueba desde consola o con Node. Mantenlo así.
- Usa `textContent` y nodos DOM; `innerHTML` solo para vaciar (`= ""`).

## Mapa SVG: no se edita a mano

- La zona entre `<!-- MAP:START -->` y `<!-- MAP:END -->` de `index.html` y `assets/map.svg` se **generan** con `python tools/build_map.py`. Cualquier cambio manual se pierde al regenerar. Cambia el script o sus fuentes en `tools/source/`.
- Ids del SVG: prefijos `ccaa-` y `prov-`, minúsculas, sin tildes. Comunidades pluriprovinciales = `<g class="ccaa">` con `<path class="zone">` de provincias dentro. Comunidades uniprovinciales = un único `<path class="zone">`. Ceuta y Melilla = `<g class="zone marker">` (forma real + círculo clicable).
- Las zonas resaltadas se dibujan como copias en capas `.hl-layer` al final del SVG (contorno negro + relleno). `MapView.clearHighlights()` las elimina.
- El `svgId` de cada elemento de `data/spain.js` debe existir en el SVG, y viceversa. `checkData()` en `js/main.js` lo avisa por consola.

## Mapa del relieve (SPEC 02)

- El bloque entre `<!-- RELIEF-MAP:START -->` y `<!-- RELIEF-MAP:END -->` de `index.html`, `assets/relief.svg` y `tools/relief-preview.html` se **generan** con `python tools/build_relief_map.py` (reutiliza la proyección de `build_map.py`). No se editan a mano: las siluetas (lon/lat) y los picos viven en `tools/source/relief.json`.
- Capas de `#map-relieve`: imagen de relieve (recortada a la tierra), recuadro de Canarias, `.relief-zones` (siluetas `<path class="zone">`, ordenadas de mayor a menor área), `.relief-points` (picos: `<g class="point">` con `.hit` invisible y `.dot`) y `.outlines` (contornos de comunidades, no pulsables).
- Ids: `sist-`, `sub-`, `dep-`, `pico-`. Las imágenes son recortes de Natural Earth (dominio público; ver `assets/MAP-LICENSE.md`); `tools/crop_relief.py` los regenera a partir del raster original, que no está en el repositorio.
- `MapView.setMap(id)` elige el mapa activo (`map` político, `map-relieve`). En el relieve la pulsación devuelve todos los elementos bajo el punto (picos primero, zonas de menor a mayor área): el primero es el "pulsado", pero se acierta si la pregunta era por cualquiera. El radio del `.hit` de los picos se recalcula para medir ≥ 44 px en pantalla.
- Los `<svg>` no tienen la propiedad `.hidden`: usa el atributo `hidden` (`setAttribute`/`removeAttribute`).
- Revisar siluetas: abre `tools/relief-preview.html` con doble clic.

## Modelo de datos

- Temas: `THEMES` (`js/themes.js`) enlaza cada tema con su lista de elementos y su mapa. `ELEMENTS` (político) y `RELIEF` (`data/relief.js`) son listas paralelas; los ids no chocan. `Game.element(theme, id)` busca en el tema; `getElement` solo en `ELEMENTS`.
- Relieve: 22 elementos (11 `sistema`, 2 `submeseta`, 2 `depresion` y 7 `pico` de tipo `point`). Sin niveles: se pregunta el conjunto de 15 y los picos solo si `includePeaks` es `true` (interruptor del menú, no se guarda).
- Cada zona del político es **un solo elemento** en `ELEMENTS` (`data/spain.js`). Las 7 comunidades uniprovinciales tienen `levels: ["ccaa", "provincia"]` y no duplican su provincia. Ceuta y Melilla son solo de nivel `"ccaa"`. Total: 62 elementos (19 de comunidad, 43 provincias de comunidades pluriprovinciales).
- Los nombres viven solo en `data/spain.js` (político) y `data/relief.js` (relieve, solo castellano): lista `names` con `{lang, text}`, castellano primero. `displayName(el)` los une con " / " sin repetir.
- El motor implementa `type: "zone"` y `"point"` (picos). `"line"` queda para los ríos (spec futura).

## Progreso y medallas

- Clave `educa:v1:progress`, con `version: 1`. Si cambias el formato, sube la versión y migra.
- Las **medallas no se guardan**: `computeMedal` las calcula desde `elements`, y `computeReliefMedal(includePeaks)` la única del relieve (todo salvo picos, que cuentan solo si `includePeaks`). Umbrales como constantes en `js/medals.js`.
- Todas las lecturas y escrituras de `localStorage` van en `try/catch`, con respaldo en memoria.

## Pruebas

- `node tools/smoke-test.js` desde la raíz: datos, SVG, las 12 combinaciones de juego, puntos y medallas. Debe terminar sin ningún `FAIL`. Cubre también el relieve (22 elementos, partidas con y sin picos, medalla de Relieve).
- La herramienta de navegador no abre `file://`. Para probar en el navegador, sirve la carpeta con `python -m http.server 8765 --bind 127.0.0.1` y **detén el servidor al terminar**.
- Comprueba también la consola (debe decir "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…") y que no haya scroll horizontal a 768 y 1280 px.

## Flujo de trabajo con specs

- Las specs están en `specs/NN-slug.md`, con estado, alcance, plan por pasos y criterios de aceptación. `specs/.spec-config.yml` controla la creación automática de ramas.
- Se implementa en una rama `spec-NN-slug`. Los criterios de aceptación de la spec 01 están todos marcados como cumplidos; la spec 02 (relieve) está implementada paso a paso, pendiente de verificar sus criterios.
- Si una decisión cambia el alcance (p. ej. la posición de Ceuta y Melilla), actualiza también la spec.
- Los commits terminan con las líneas de atribución que indique el entorno.

## Cosas pendientes conocidas

- Las formas de Ceuta y Melilla del GeoJSON son toscas; el marcador compensa.
- Los nombres y las siluetas del relieve no están contrastados con el libro (Revuela); los revisa la usuaria.
- No se ha probado con un dispositivo táctil real.
