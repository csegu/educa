# CLAUDE.md

Guía para trabajar en este proyecto (ConsoEduca): un juego web estático con dos áreas, Sociales (comunidades, provincias, relieve y ríos de España) y Matemáticas (tablas de multiplicar). Descripción general y uso en `README.md`; especificaciones en `specs/`.

## Idioma

- Todo el texto visible de la app, la documentación, los comentarios, los commits y las specs van en **español de España con tuteo** ("pulsa", "elige"). Nunca voseo.
- El código (identificadores) está en inglés, salvo los ids de datos, que son slugs en español sin tildes (`ccaa-castilla-y-leon`).

## Restricciones técnicas (no las rompas)

- **HTML + CSS + JS puro.** Sin frameworks, sin paso de compilación, sin dependencias de ejecución.
- **`<script>` clásicos, sin módulos ES y sin `fetch`**: la app debe funcionar abriendo `index.html` con doble clic (`file://`). Por eso los SVG van incrustados en `index.html` y los datos son `.js`.
- Las funciones y objetos son globales (`Game`, `MapView`, `Ui`, `ELEMENTS`, `loadProgress`…). El orden de carga está en `index.html`: `data/spain.js`, `data/relief.js`, `data/math.js`, `data/rivers.js`, `js/themes.js`, `storage`, `medals`, `map`, `game`, `math`, `ui`, `math-ui`, `main`.
- `js/game.js` y `js/math.js` **no tocan el DOM ni `localStorage`**: se prueban desde consola o con Node. Mantenlo así.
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

## Mapa de ríos (SPEC 03)

- El bloque entre `<!-- RIVERS-MAP:START -->` y `<!-- RIVERS-MAP:END -->` de `index.html` y `assets/rivers.svg` se **generan** con `python tools/build_rivers_map.py` (reutiliza `project_main` y los contornos de `build_map.py` y la imagen `assets/relief.jpg`). No se editan a mano: los trazos viven en `tools/source/rivers.geojson` (Natural Earth, dominio público) y `tools/source/rivers.json`.
- `rivers.json`, por río: `ne_names` (tramos de Natural Earth que se unen), `simplify` (grados), `extend` (`[lon, lat]`: prolonga hasta el mar cuando Natural Earth lo corta; Guadalquivir, Tajo y Duero) y `coords` (trazo a mano; Júcar y Segura no vienen en Natural Earth y son aproximados).
- Capas de `#map-rios` (solo península, sin Canarias ni Baleares): imagen de relieve, `.outlines` (contornos atenuados, no pulsables) y `.river-lines` con un `<g class="river" id="rio-…">` por río: `<path class="line">` visible y `<path class="hit">` invisible y ancho encima. Los trazos llevan atributos de presentación para verse también al abrir `assets/rivers.svg` suelto (sin `styles.css`).
- Ids: `rio-`. `MapView.setMap("map-rios")`: la pulsación devuelve los ríos bajo el punto del más corto al más largo (por longitud del trazo): el primero es el "pulsado", pero se acierta si la pregunta era por cualquiera (como en el relieve). El grosor del `.hit` se recalcula para medir ≥ 44 px en pantalla (`updatePointSizes`).
- El río resaltado se dibuja en una capa `.hl-layer.hl-river` (trazo de color sobre otro negro, grosores en línea recalculados con la escala).

## Áreas y Matemáticas (SPEC 04)

- La app abre en `screen-areas` ("Sociales" y "Matemáticas"). `AREAS` (`js/themes.js`) lista los temas de cada área; "Sociales" lleva a `screen-themes` (botón "‹ Cambiar de área") y "Matemáticas" a `screen-menu-math`. `tablas` **no** está en `THEMES`: no tiene lista de elementos ni mapa.
- `data/math.js`: `MULTIPLICATIONS` (144, generadas con dos bucles; ids `mul-AxB` sin ceros, `a` y `b` de 1 a 12) y `mulId`. La tabla `n` son las operaciones con primer factor `n` (`7 × 8` es de la tabla del 7, `8 × 7` de la del 8).
- `js/math.js`: motor `MathGame` (`start({mode, tables})`, `next`, `answer`, `operation`). `answer(g, valor)` devuelve `null` con una respuesta vacía o no entera (la pregunta sigue pendiente), o `{ correct, points, correctId, correctAnswer, streak }`. Usa `Game.POINTS_HIT` y `Game.streakBonus`: los puntos y la racha son los de Sociales. Partida rápida de 10 (todas si hay menos), completa = 12 por tabla, y repaso de las falladas.
- `js/math-ui.js`: `MathUi` (menú, partida, feedback). Un único `press(tecla)` recibe el teclado en pantalla y el físico, para no contar dos veces una pulsación. La respuesta se muestra en un elemento de texto, no en un `<input>` (para que no se abra el teclado del sistema). La selección de tablas no se guarda: al abrir la app no hay ninguna marcada y el botón de jugar está desactivado.
- La pantalla final es la misma (`screen-end`) para las dos áreas: `Ui.showEnd({ score, hits, answered, bestStreak, missed, perfectText, onAgain, onMenu })`; Sociales no pasa `onAgain`.
- Medallas: `computeTableMedal(n)` y `allTableMedals()` (una por tabla, 12; mínimo 3 intentos por operación, es decir 36 respuestas). "Mi progreso" tiene una sección por área; las tablas se ven también desde el botón del menú de Matemáticas.

## Modelo de datos

- Temas: `THEMES` (`js/themes.js`) enlaza cada tema con su lista de elementos y su mapa. `ELEMENTS` (político) y `RELIEF` (`data/relief.js`) son listas paralelas; los ids no chocan. `Game.element(theme, id)` busca en el tema; `getElement` solo en `ELEMENTS`.
- Ríos: `RIVERS` y `VERTIENTES` en `data/rivers.js`. 8 elementos de tipo `line` (5 `atlantica` y 3 `mediterranea`, dato `vertiente`). Sin niveles (`level: "rio"`). La vertiente no es un elemento: es un dato del río. La lista es provisional (la revisa la usuaria).
- Relieve: 22 elementos (11 `sistema`, 2 `submeseta`, 2 `depresion` y 7 `pico` de tipo `point`). Sin niveles: se pregunta el conjunto de 15 y los picos solo si `includePeaks` es `true` (interruptor del menú, no se guarda).
- Cada zona del político es **un solo elemento** en `ELEMENTS` (`data/spain.js`). Las 7 comunidades uniprovinciales tienen `levels: ["ccaa", "provincia"]` y no duplican su provincia. Ceuta y Melilla son solo de nivel `"ccaa"`. Total: 62 elementos (19 de comunidad, 43 provincias de comunidades pluriprovinciales).
- Los nombres viven solo en `data/spain.js` (político) y `data/relief.js` (relieve, solo castellano): lista `names` con `{lang, text}`, castellano primero. `displayName(el)` los une con " / " sin repetir.
- El motor implementa `type: "zone"`, `"point"` (picos) y `"line"` (ríos).
- Juegos (`kind`): `where`, `name` y, solo en ríos, `watershed` (la pregunta es un río y se responde con el id de una vertiente; `Game.answer` devuelve `correctId` = río y `correctOption` = vertiente correcta). La partida rápida es de 10 preguntas, y de 5 en ríos (`RIVERS_QUICK_QUESTIONS`).

## Progreso y medallas

- Clave `educa:v1:progress`, con `version: 1`. Si cambias el formato, sube la versión y migra.
- Las **medallas no se guardan**: `computeMedal` las calcula desde `elements`, `computeTableMedal(n)` la de cada tabla de multiplicar, y `computeReliefMedal(includePeaks)` la única del relieve (todo salvo picos, que cuentan solo si `includePeaks`) y `computeRiverMedal()` la única de los ríos. Las respuestas de los tres juegos de ríos, incluido el de vertiente, suman al mismo `rio-…`. Umbrales como constantes en `js/medals.js`.
- Todas las lecturas y escrituras de `localStorage` van en `try/catch`, con respaldo en memoria.

## Pruebas

- `node tools/smoke-test.js` desde la raíz: datos, SVG, las 12 combinaciones de juego, puntos y medallas. Cubre también las tablas (144 operaciones, motor `MathGame` y medallas por tabla). Debe terminar sin ningún `FAIL`. Cubre también el relieve (22 elementos, partidas con y sin picos, medalla de Relieve) y los ríos (8 elementos, partidas where, name y watershed rápidas y completas, medalla de Ríos y ids en `#map-rios`).
- La herramienta de navegador no abre `file://`. Para probar en el navegador, sirve la carpeta con `python -m http.server 8765 --bind 127.0.0.1` y **detén el servidor al terminar**.
- Comprueba también la consola (debe decir "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…" y "Datos de los ríos correctos: 8 elementos…") y que no haya scroll horizontal a 768 y 1280 px.

## Flujo de trabajo con specs

- Las specs están en `specs/NN-slug.md`, con estado, alcance, plan por pasos y criterios de aceptación. `specs/.spec-config.yml` controla la creación automática de ramas.
- Se implementa en una rama `spec-NN-slug`. Los criterios de aceptación de la spec 01 están todos marcados como cumplidos; la spec 02 (relieve) está implementada paso a paso, pendiente de verificar sus criterios, ; la spec 03 (ríos y vertientes) está implementada, con todos sus criterios marcados; la spec 04 (áreas y tablas de multiplicar) está implementada, con todos sus criterios marcados.
- Si una decisión cambia el alcance (p. ej. la posición de Ceuta y Melilla), actualiza también la spec.
- Los commits terminan con las líneas de atribución que indique el entorno.

## Cosas pendientes conocidas

- Las formas de Ceuta y Melilla del GeoJSON son toscas; el marcador compensa.
- Los nombres y las siluetas del relieve no están contrastados con el libro (Revuela); los revisa la usuaria.
- Las tablas de multiplicar (spec 04) se han probado en el navegador a mano por la usuaria; el emulador táctil y un dispositivo táctil real siguen sin probarse.
- No se ha probado con un dispositivo táctil real ni con el emulador táctil del navegador (los ríos se han probado con clics simulados).
- Los trazos del Júcar y el Segura son aproximados (a mano); la lista de ríos no está contrastada con el libro.
