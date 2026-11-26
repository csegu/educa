# CLAUDE.md

Guía para trabajar en este proyecto: un juego web estático para repasar comunidades y provincias de España. Descripción general y uso en `README.md`; especificaciones en `specs/`.

## Idioma

- Todo el texto visible de la app, la documentación, los comentarios, los commits y las specs van en **español de España con tuteo** ("pulsa", "elige"). Nunca voseo.
- El código (identificadores) está en inglés, salvo los ids de datos, que son slugs en español sin tildes (`ccaa-castilla-y-leon`).

## Restricciones técnicas (no las rompas)

- **HTML + CSS + JS puro.** Sin frameworks, sin paso de compilación, sin dependencias de ejecución.
- **`<script>` clásicos, sin módulos ES y sin `fetch`**: la app debe funcionar abriendo `index.html` con doble clic (`file://`). Por eso el SVG va incrustado en `index.html` y los datos son un `.js`.
- Las funciones y objetos son globales (`Game`, `MapView`, `Ui`, `ELEMENTS`, `loadProgress`…). El orden de carga está en `index.html`: `data/spain.js`, `storage`, `medals`, `map`, `game`, `ui`, `main`.
- `js/game.js` **no toca el DOM ni `localStorage`**: se prueba desde consola o con Node. Mantenlo así.
- Usa `textContent` y nodos DOM; `innerHTML` solo para vaciar (`= ""`).

## Mapa SVG: no se edita a mano

- La zona entre `<!-- MAP:START -->` y `<!-- MAP:END -->` de `index.html` y `assets/map.svg` se **generan** con `python tools/build_map.py`. Cualquier cambio manual se pierde al regenerar. Cambia el script o sus fuentes en `tools/source/`.
- Ids del SVG: prefijos `ccaa-` y `prov-`, minúsculas, sin tildes. Comunidades pluriprovinciales = `<g class="ccaa">` con `<path class="zone">` de provincias dentro. Comunidades uniprovinciales = un único `<path class="zone">`. Ceuta y Melilla = `<g class="zone marker">` (forma real + círculo clicable).
- Las zonas resaltadas se dibujan como copias en capas `.hl-layer` al final del SVG (contorno negro + relleno). `MapView.clearHighlights()` las elimina.
- El `svgId` de cada elemento de `data/spain.js` debe existir en el SVG, y viceversa. `checkData()` en `js/main.js` lo avisa por consola.

## Modelo de datos

- Cada zona es **un solo elemento** en `ELEMENTS` (`data/spain.js`). Las 7 comunidades uniprovinciales tienen `levels: ["ccaa", "provincia"]` y no duplican su provincia. Ceuta y Melilla son solo de nivel `"ccaa"`. Total: 62 elementos (19 de comunidad, 43 provincias de comunidades pluriprovinciales).
- Los nombres viven solo en `data/spain.js`: lista `names` con `{lang, text}`, castellano primero. `displayName(el)` los une con " / " sin repetir.
- El motor está preparado para `type: "line"` y `"point"` (specs futuras de relieve y ríos), pero solo se implementa `"zone"`.

## Progreso y medallas

- Clave `educa:v1:progress`, con `version: 1`. Si cambias el formato, sube la versión y migra.
- Las **medallas no se guardan**: `computeMedal` las calcula desde `elements`. Umbrales como constantes en `js/medals.js`.
- Todas las lecturas y escrituras de `localStorage` van en `try/catch`, con respaldo en memoria.

## Pruebas

- `node tools/smoke-test.js` desde la raíz: datos, SVG, las 12 combinaciones de juego, puntos y medallas. Debe terminar sin ningún `FAIL`.
- La herramienta de navegador no abre `file://`. Para probar en el navegador, sirve la carpeta con `python -m http.server 8765 --bind 127.0.0.1` y **detén el servidor al terminar**.
- Comprueba también la consola (debe decir "Datos correctos: 62 elementos…") y que no haya scroll horizontal a 768 y 1280 px.

## Flujo de trabajo con specs

- Las specs están en `specs/NN-slug.md`, con estado, alcance, plan por pasos y criterios de aceptación. `specs/.spec-config.yml` controla la creación automática de ramas.
- Se implementa en una rama `spec-NN-slug`. Los criterios de la spec 01 están marcados, salvo dos pendientes de comprobar a mano (apertura con `file://` y partida con táctil real).
- Si una decisión cambia el alcance (p. ej. la posición de Ceuta y Melilla), actualiza también la spec.
- Los commits terminan con las líneas de atribución que indique el entorno.

## Cosas pendientes conocidas

- Las formas de Ceuta y Melilla del GeoJSON son toscas; el marcador compensa.
- Los nombres no están contrastados con el libro (Revuela); los revisa la usuaria.
- No se ha probado con un dispositivo táctil real.
