# SPEC 03 — Ríos y vertientes de España

> **Estado:** Implementada
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-03
> **Objetivo:** Un tercer tema de juego, "Ríos", en el que una niña de 4.º de primaria repasa sobre el mapa de relieve de la península los 8 ríos principales de España y la vertiente a la que desembocan, con su propia medalla y progreso.

---

## Alcance

**Dentro:**

- Un tercer tema de juego, "Ríos", independiente de "Comunidades y provincias" (SPEC 01) y "Relieve" (SPEC 02). El menú inicial permite elegirlo.
- Un mapa propio, `#map-rios`, con el relieve de la península como fondo (reutiliza `assets/relief.jpg`), los ríos encima y los contornos de las comunidades atenuados y no pulsables. Solo península: sin recuadro de Canarias ni Baleares.
- 8 elementos de tipo `line`, que estrena el tipo: Miño, Duero, Tajo, Guadiana, Guadalquivir, Ebro, Júcar y Segura.
- Cada río se dibuja como línea visible, con un trazo invisible más ancho encima para pulsarlo con el dedo (al menos 44 px de área de pulsación en pantalla).
- Geometría de los ríos de Natural Earth (dominio público), simplificada y recortada a la península, y generada con un script, como en las SPEC 01 y 02.
- Cada río tiene un dato `vertiente`: `atlantica` o `mediterranea`. No es un elemento propio ni tiene zonas dibujadas.
- Tres tipos de juego en el menú de Ríos:
  - "¿Dónde está X?": se pide pulsar el río.
  - "¿Cómo se llama esto?": se resalta un río y se elige entre 4 nombres.
  - "¿A qué vertiente va este río?": se resalta un río y se elige entre las 2 vertientes.
- Los dos modos de la SPEC 01 con los tres juegos: partida rápida (5 preguntas en este tema) y completar el mapa (los 8 ríos). Si hay fallos, ronda de repaso, igual que en las SPEC 01 y 02.
- Una única medalla de "Ríos", con las reglas de siempre (mínimo 3 intentos por elemento; bronce ≥ 60 %, plata ≥ 80 %, oro ≥ 95 %). Las respuestas de vertiente cuentan como una respuesta más del río.
- Progreso guardado en `localStorage`, junto al de las SPEC 01 y 02.
- Nombres solo en castellano, en un fichero de datos nuevo, para que la usuaria los revise.
- Lista inicial provisional, ajustable editando datos cuando se sepa qué ríos estudian.

**Fuera de alcance (para specs futuras):**

- Más ríos, afluentes y la vertiente Cantábrica (Nalón y otros).
- Cuencas hidrográficas como zonas pulsables y coloreado del mapa por vertiente.
- Lagos, embalses, humedales, deltas y desembocaduras.
- Información asociada: longitud, nacimiento, ciudades que atraviesa o comunidades. Solo se pregunta el nombre y la vertiente.
- Ríos de Canarias y Baleares, y el recuadro de Canarias en este mapa.
- Mezclar ríos con relieve o con comunidades y provincias en una misma partida.
- Una medalla por tipo de juego o por vertiente.
- Zoom y desplazamiento del mapa, salvo que la prueba táctil lo exija.
- Alinear la lista con el índice exacto del libro. La revisa la usuaria.
- Modo offline o PWA, varios perfiles y tests automatizados de interfaz.

---

## Modelo de datos

### Datos fijos: `data/rivers.js`

Fichero nuevo con el array `RIVERS`, paralelo a `ELEMENTS` y `RELIEF` y con la misma forma. No cambian ni `data/spain.js` ni `data/relief.js`.

```js
const RIVERS = [
  {
    id: "rio-ebro",
    type: "line",                    // primer elemento de tipo "line"
    kind: "rio",
    levels: ["rio"],
    parentId: null,
    svgId: "rio-ebro",
    vertiente: "mediterranea",       // "atlantica" | "mediterranea"
    names: [{ lang: "es", text: "Ebro" }]
  }
];
```

Ids previstos, 8 en total:

- **Atlántica (5):** `rio-mino`, `rio-duero`, `rio-tajo`, `rio-guadiana`, `rio-guadalquivir`.
- **Mediterránea (3):** `rio-ebro`, `rio-jucar`, `rio-segura`.

Las vertientes y sus nombres visibles viven en una constante de `data/rivers.js`:

```js
const VERTIENTES = [
  { id: "atlantica",    label: "Vertiente atlántica" },
  { id: "mediterranea", label: "Vertiente mediterránea" }
];
```

### Temas

Se añade una entrada a `THEMES` (`js/themes.js`). Las otras dos no cambian.

```js
rios: { label: "Ríos", elements: RIVERS, mapId: "map-rios" }
```

### SVG de ríos (en `index.html`, generado con `tools/build_rivers_map.py`)

```text
<svg id="map-rios">
  <image class="relief-base" ...>    el relieve de la península, el mismo recorte que en #map-relieve
  <g class="river-lines">            <g class="river" id="rio-..."> con <path class="line"> visible
                                     y <path class="hit"> invisible, ancho, encima
  <g class="outlines">               contornos de las comunidades, sin id, no pulsables, atenuados
</svg>
```

Los ríos se dibujan como `<path>` abiertos, uno por río. Si Natural Earth los trae en varios tramos, el script los une en un único trazo por `svgId`. El grosor del `.hit` se recalcula para medir al menos 44 px en pantalla, igual que el de los picos.

### Fuente de geometría

Los trazos salen de los ríos de Natural Earth (dominio público), filtrados por nombre, simplificados y proyectados con `project_main` de `build_map.py`. El filtro y la simplificación se configuran en `tools/source/rivers.json`:

```js
// tools/source/rivers.json
{
  "rio-ebro": { "ne_names": ["Ebro"], "simplify": 0.01 }
}
```

La geometría original (GeoJSON recortado a la península) se guarda en `tools/source/rivers.geojson`. El origen y la licencia se anotan en `assets/MAP-LICENSE.md`. Si algún río no se puede obtener o unir, se define a mano en `rivers.json` con lon/lat.

### Estado de la partida (en memoria)

El objeto `game` de las SPEC 01 y 02 no cambia de forma. Solo se amplían los valores permitidos:

```js
const game = {
  // ...campos de las SPEC 01 y 02...
  theme: "rios",             // "politico" | "relieve" | "rios"
  kind: "watershed",         // "where" | "name" | "watershed" (nuevo, solo en "rios")
  level: "rio"               // sin selección de nivel: siempre "rio"
};
```

`includePeaks` no se usa en este tema. Los 3 juegos se preguntan sobre los 8 elementos.

### Progreso guardado

No cambia el formato. Se mantienen la clave `educa:v1:progress` y `version: 1`. Las respuestas de los ríos se guardan en `elements` con su id (`rio-…`), que no colisiona con los demás. Los tres juegos, incluido el de vertiente, actualizan `seen` y `correct` del mismo río. Puntos y racha de `stats` son compartidos entre temas. No hace falta migrar porque solo se añaden claves.

### Convenciones

- Prefijo de id: `rio-`, en minúsculas y sin tildes.
- El `svgId` de cada elemento de `RIVERS` debe existir en `#map-rios`, y viceversa. `checkData()` pasa a validar también este mapa.
- Pulsar un río es pulsar su `.hit`. Si cae en dos ríos (cruces o desembocaduras próximas), gana el de trazo más corto.
- La medalla de "Ríos" se calcula con los 8 elementos de `RIVERS`. Mismos umbrales y mínimo de 3 intentos que en las SPEC 01 y 02.
- En el juego de vertiente las opciones son siempre las de `VERTIENTES`, con la correcta una sola vez. El orden es fijo.
- La partida rápida de este tema hace 5 preguntas, una constante propia del tema. "Completar el mapa" pregunta los 8.
- Puntos y racha: iguales que en las SPEC 01 y 02.

---

## Plan de implementación

Ficheros nuevos o modificados:

```text
data/rivers.js                  # NUEVO: RIVERS (8 elementos) y VERTIENTES
js/themes.js                    # + tema "rios"
tools/build_rivers_map.py       # NUEVO: genera el SVG de ríos (reutiliza project_main y los contornos de build_map.py y la imagen de build_relief_map.py)
tools/source/rivers.geojson     # NUEVO: ríos de Natural Earth recortados a la península
tools/source/rivers.json        # NUEVO: nombres de Natural Earth y simplificación por río; trazos a mano si hacen falta
assets/rivers.svg               # NUEVO: copia generada del SVG de ríos
assets/MAP-LICENSE.md           # se amplía con el origen y la licencia de los ríos
index.html                      # + bloque RIVERS-MAP:START/END (generado), pantallas y orden de scripts
css/styles.css                  # estilos de ríos, .hit y ríos resaltados
js/game.js                      # acepta theme "rios" y kind "watershed"
js/medals.js                    # medalla de Ríos
js/map.js                       # tipo line, resaltado de ríos y resolución de cruces
js/ui.js, js/main.js            # elección de tema, menú de ríos, juego de vertiente, validación de datos
tools/smoke-test.js             # se amplía con el tema ríos
```

Orden de carga: `data/spain.js`, `data/relief.js`, `data/rivers.js`, `js/themes.js`, `storage`, `medals`, `map`, `game`, `ui`, `main`. Siguen siendo `<script>` clásicos.

1. **Datos y tema.** Crear `data/rivers.js` con los 8 ríos y `VERTIENTES`, añadir `rios` a `THEMES` y enlazar el fichero en `index.html`. Prueba: las apps política y de relieve se comportan igual, `node tools/smoke-test.js` sigue sin `FAIL`, y en consola `RIVERS.length === 8` y `THEMES.rios.elements === RIVERS`.
2. **Motor con ríos.** En `game.js`, aceptar `theme: "rios"` con `level: "rio"` y construir la cola desde `RIVERS`. La partida rápida de este tema hace **5 preguntas** (en vez de 10), una constante propia del tema; "completar el mapa" pregunta los 8. Prueba: ampliar `smoke-test.js` con partidas "where" y "name" × rápida y completa, comprobar tamaños de cola (5 en rápida y 8 en completa), sin duplicados, y que los distractores de "name" son 3 ríos distintos.
3. **Juego de vertiente.** En `game.js`, añadir `kind: "watershed"`: la pregunta es un río y las opciones son las 2 vertientes. Prueba: `smoke-test.js` con las 2 partidas ("watershed" × rápida y completa), comprobando colas de 5 y 8, 2 opciones distintas, la correcta una sola vez, y que acertar suma `seen` y `correct` al mismo `id` del río.
4. **Medalla de Ríos.** En `medals.js`, añadir `computeRiverMedal` con los 8 elementos, mínimo 3 intentos y umbrales 60/80/95 %. Prueba: `smoke-test.js` con progreso simulado: sin medalla, bronce, plata y oro, y un río con menos de 3 intentos que bloquea la medalla.
5. **Fuente de los ríos.** Descargar los ríos de Natural Earth (`ne_10m_rivers_lake_centerlines`), recortarlos a la península y guardarlos en `tools/source/rivers.geojson`. Anotar en `rivers.json` los nombres de Natural Earth de cada río y su simplificación, y ampliar `assets/MAP-LICENSE.md`. Prueba: los 8 ríos aparecen en el GeoJSON y la licencia está documentada. Si alguno falta o viene partido sin posibilidad de unirlo, se define a mano en `rivers.json` con lon/lat.
6. **Mapa de ríos.** Crear `tools/build_rivers_map.py`: reutiliza el relieve de la península de `build_relief_map.py`, los contornos de comunidades de `build_map.py` y dibuja cada río como `<g class="river">` con `.line` visible y `.hit` ancho invisible, y escribe el bloque `RIVERS-MAP` en `index.html` y `assets/rivers.svg`. Prueba: servir la carpeta, quitar `hidden` del mapa desde la consola y comprobar que los ríos pasan por donde deben sobre el relieve y que los 8 `svgId` existen. `checkData()` imprime "Datos de los ríos correctos: 8 elementos…".
7. **Mapa interactivo de ríos.** En `map.js`, activar `map-rios` en `setMap`, devolver el río bajo el punto, resaltarlo (trazo grueso con contorno oscuro en una capa `.hl-layer`) y resolver cruces eligiendo el más corto. Prueba: pulsar cada río imprime su nombre en consola, y el `.hit` mide al menos 44 px en pantalla a 768 y 1280 px.
8. **Elección de tema y menú de ríos.** En `ui.js`, el tercer tema en la pantalla inicial y el menú de ríos con los 3 juegos y los 2 modos, sin selector de nivel. Prueba: cada una de las 6 combinaciones (3 juegos × 2 modos) arranca el motor con la configuración correcta en consola.
9. **Juegos "¿Dónde está?" y "¿Cómo se llama?" con ríos.** Conectar ambos con el mapa de ríos: el texto de la pregunta dice "el río", el río preguntado se resalta y los distractores son los otros ríos. Prueba: jugar 5 preguntas de cada juego y comprobar 4 opciones distintas, feedback correcto y que el resaltado se ve sobre el relieve en los 8 ríos.
10. **Juego de vertiente en la interfaz.** Mostrar el río resaltado, el texto "¿A qué vertiente va este río?" y 2 botones, "Vertiente atlántica" y "Vertiente mediterránea". Prueba: jugar una partida completa, con aciertos y fallos, y comprobar feedback, puntos, racha y repaso de fallos.
11. **Progreso y medalla de Ríos.** En la pantalla de progreso, mostrar la medalla de Ríos, el porcentaje y el estado por río. Prueba: con progreso simulado en `localStorage` se ven "sin medalla", bronce, plata y oro, y el progreso de los tres temas se conserva tras recargar.
12. **Adaptación táctil.** Ajustar `styles.css` para que los ríos tengan área de pulsación de al menos 44 px y que el menú y el mapa se vean bien en 768 y 1280 px. Prueba: jugar una partida completa en el emulador táctil, sin scroll horizontal.
13. **Documentación.** Actualizar `README.md` y `CLAUDE.md` con el tema "Ríos", `data/rivers.js`, el tipo `line`, `build_rivers_map.py` y la regla de que el bloque `RIVERS-MAP` se genera. Actualizar el estado de la spec. Prueba: `node tools/smoke-test.js` termina sin `FAIL` y la consola dice "Datos correctos: 62 elementos…", "Datos del relieve correctos: 22 elementos…" y "Datos de los ríos correctos: 8 elementos…".

---

## Criterios de aceptación

**Arranque y datos**

- [x] Al abrir `index.html` con doble clic (`file://`) la app carga sin errores en la consola, y el mapa de ríos muestra el relieve de la península.
- [x] La consola muestra "Datos correctos: 62 elementos…", "Datos del relieve correctos: 22 elementos…" y "Datos de los ríos correctos: 8 elementos…".
- [x] `RIVERS` tiene 8 entradas (5 de vertiente atlántica y 3 de mediterránea), y el `svgId` de cada una existe en `#map-rios`.
- [x] Las apps política y de relieve funcionan igual que antes, y `node tools/smoke-test.js` termina sin ningún `FAIL`.
- [x] `tools/source/rivers.geojson` existe, y el origen y la licencia de los ríos están anotados en `assets/MAP-LICENSE.md`.
- [x] Los ríos se generan solo con `python tools/build_rivers_map.py`, y regenerar no cambia el resultado.

**Mapa de ríos**

- [x] El mapa muestra los 8 ríos como líneas visibles sobre el relieve de la península, sin recuadro de Canarias.
- [x] Los contornos de las comunidades se ven atenuados sobre el relieve y no responden a pulsaciones.
- [x] Cada río pasa por su zona real sobre el relieve: nace en la cordillera o meseta correcta y desemboca en la costa de su vertiente.
- [x] Pulsar un río devuelve su elemento, y el área de pulsación mide al menos 44 px de ancho en pantalla a 768 y 1280 px.
- [x] Si una pulsación cae en dos ríos, gana el más corto.
- [x] Un río preguntado se resalta con trazo grueso y contorno oscuro y se distingue sobre el relieve en los 8 ríos.

**Menú**

- [x] El menú inicial permite elegir entre "Comunidades y provincias", "Relieve" y "Ríos".
- [x] El menú de ríos permite elegir tipo de juego (3) y modo (2), sin selector de nivel, y las 6 combinaciones arrancan una partida.

**Partidas**

- [x] Una partida rápida de ríos hace exactamente 5 preguntas sin repetir río, más una ronda de repaso si hay fallos.
- [x] Una partida de "completar el mapa" pregunta los 8 ríos exactamente una vez y muestra el contador "n/8".
- [x] En "¿Cómo se llama esto?" aparecen 4 nombres distintos, con el correcto una sola vez.
- [x] En "¿A qué vertiente va este río?" aparecen 2 botones, "Vertiente atlántica" y "Vertiente mediterránea", y la correcta es la del dato `vertiente` del río.
- [x] Puntos, racha, feedback de acierto y fallo y repaso de fallos funcionan igual que en las SPEC 01 y 02, también en el juego de vertiente.
- [x] Ninguna partida tiene límite de tiempo.

**Progreso y medalla**

- [x] Tras responder en ríos, `localStorage["educa:v1:progress"]` conserva `version: 1` y contiene el `seen` y `correct` del río con su id (`rio-…`).
- [x] Una respuesta del juego de vertiente suma al `seen` y `correct` del mismo río, sin crear otra clave.
- [x] Al recargar, el progreso de los tres temas se conserva.
- [x] La medalla de Ríos no se concede si algún río tiene menos de 3 intentos.
- [x] Con los 8 ríos con 3 o más intentos, la medalla es bronce con ≥ 60 %, plata con ≥ 80 % y oro con ≥ 95 %.
- [x] Si `localStorage` no está disponible, la app sigue funcionando sin errores.

**Adaptación e idioma**

- [x] Se puede jugar una partida completa de ríos con táctil a 768 px y con ratón a 1280 px, sin scroll horizontal.
- [x] Todos los textos visibles están en español de España.

---

## Decisiones

**Alcance y reparto**

- **Sí:** los ríos son un tema aparte, con su propio mapa, menú y medalla. Los ríos cruzan varias comunidades y mezclarlos con provincias o relieve haría las partidas y las medallas confusas.
- **No:** mezclar ríos con relieve o con comunidades en una misma partida. Si hiciera falta, iría en otra spec.
- **Sí:** empezar con 8 ríos: Miño, Duero, Tajo, Guadiana, Guadalquivir, Ebro, Júcar y Segura. No se sabe todavía qué ríos estudian, así que la lista es provisional y se ajusta editando datos.
- **No:** afluentes, más ríos, la vertiente Cantábrica (Nalón), lagos, embalses ni desembocaduras. Entrarían en otra spec.
- **No:** ríos de Canarias y Baleares. El mapa es solo de la península, sin recuadro.
- **Sí:** la lista la propone Claude y la revisa la usuaria, como en las SPEC 01 y 02. No se ha contrastado con el libro.

**Modelo de datos**

- **Sí:** un array `RIVERS` en `data/rivers.js`, paralelo a `ELEMENTS` y `RELIEF`, y una entrada nueva en `THEMES`. No se tocan los otros dos conjuntos.
- **Sí:** los ríos son `type: "line"`, que estrena el tipo reservado desde la SPEC 01. La SPEC 02 lo descartó para las cordilleras por ser difíciles de pulsar, pero los ríos no tienen otra forma natural y se resuelve con un trazo invisible más ancho encima (`.hit`).
- **No:** dibujar cuencas hidrográficas como zonas pulsables. Es más trabajo y la usuaria estudia los ríos, no las cuencas.
- **Sí:** la vertiente es un dato del río (`vertiente`), no un elemento propio. No hay zonas de vertiente que dibujar y la pregunta se resuelve con los datos que ya hay.
- **No:** colorear el mapa por vertiente. Mostraría la respuesta del juego de vertiente.
- **Sí:** `VERTIENTES` es una constante en `data/rivers.js`, con las dos vertientes de los 8 ríos. Añadir la Cantábrica más adelante es añadir una entrada.
- **Sí:** el nombre del tipo de juego en el código es `"watershed"` (identificador en inglés), y en pantalla "¿A qué vertiente va este río?".

**Mapa y fuente**

- **Sí:** reutilizar el relieve de la península como fondo (`assets/relief.jpg`), con los ríos encima y los contornos de las comunidades atenuados. Los ríos se ven donde nacen y no se necesita otra imagen.
- **No:** crear una imagen nueva ni usar el mapa político como fondo. Menos contexto y más peso.
- **Sí:** geometría de Natural Earth (dominio público, la misma fuente que las imágenes de la SPEC 02), simplificada y recortada a la península, y guardada en `tools/source/rivers.geojson`.
- **No:** dibujar los ríos a mano como método principal. Solo si algún río no se encuentra o no se puede unir.
- **Sí:** el SVG se genera con `tools/build_rivers_map.py` y no se edita a mano, igual que los otros dos mapas.
- **Sí:** cuando una pulsación cae en dos ríos, gana el más corto. Es la regla análoga a "gana la menor área" del relieve.
- **Sí:** el área de pulsación es un trazo invisible de al menos 44 px en pantalla, como el `.hit` de los picos.

**Juego y progreso**

- **Sí:** tres juegos en el tema: "¿Dónde está?", "¿Cómo se llama esto?" y "¿A qué vertiente va este río?". Los dos primeros son los de las SPEC 01 y 02.
- **Sí:** la pregunta de vertiente es un tercer tipo de juego, no una pregunta extra dentro de "¿Cómo se llama esto?". Es una partida con sus mismos modos y su propio resultado.
- **No:** la vertiente como pregunta tras acertar el nombre. Haría las respuestas dependientes entre sí.
- **Sí:** las respuestas de vertiente cuentan como una respuesta más del río en `seen` y `correct`. Una sola medalla y sin tocar el formato.
- **Sí:** partida rápida de 5 preguntas en este tema (no 10), porque solo hay 8 elementos. "Completar el mapa" pregunta los 8.
- **No:** una medalla por tipo de juego o por vertiente. Se puede refinar más adelante.
- **Sí:** misma clave `educa:v1:progress` y `version: 1`. Solo se añaden ids `rio-…` a `elements`, sin colisión y sin migración.
- **Sí:** puntos y racha compartidos entre temas. Sin límite de tiempo, y el fallo no resta puntos.
- **Sí:** las opciones de vertiente son 2 y van siempre en el mismo orden.

**Idioma y contenido**

- **Sí:** nombres solo en castellano, en `data/rivers.js`. Ninguno tiene un nombre cooficial que se estudie.

**Calidad**

- **Sí:** verificación con `node tools/smoke-test.js` (ampliado con el tema ríos), los "Prueba:" de cada paso y los criterios de aceptación.
- **No:** tests automatizados de interfaz.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Natural Earth no trae alguno de los 8 ríos, los trae partidos en tramos o con nombres distintos. | El paso 5 se resuelve antes de dibujar nada. `rivers.json` guarda los nombres de Natural Earth de cada río, y el script une los tramos. Si algún río no se puede unir, se define a mano en lon/lat. |
| Los ríos de Natural Earth son toscos o están poco detallados (el Júcar, el Segura) y no se parecen al río real. | La simplificación se ajusta por río en `rivers.json`. Si un río queda irreconocible, se corrige a mano en lon/lat sin tocar código, y la usuaria los revisa tras el paso 6. |
| Los ríos no encajan con el relieve ni con los contornos de las comunidades (otra proyección). | Se proyectan con `project_main` de `build_map.py`, la misma función que usan los otros mapas. El paso 6 comprueba el encaje sobre la imagen, y si no coincide, no se avanza. |
| Una línea fina es difícil de pulsar con el dedo. | Cada río lleva un `.hit` invisible de al menos 44 px en pantalla, recalculado como el de los picos. El paso 7 lo mide a 768 y 1280 px, y el paso 12 lo ajusta con el emulador táctil. |
| Los ríos se cruzan o desembocan muy cerca (Tajo y Guadiana en Portugal, Guadalquivir y Guadiana en el golfo de Cádiz) y la pulsación va al equivocado. | Gana el río más corto (paso 7), con una prueba específica. El recorte a la península limita los cruces. |
| El río resaltado no se distingue sobre el relieve ni sobre las líneas de los demás ríos. | Los ríos resaltados se dibujan en capas `.hl-layer` con contorno oscuro, como en las SPEC 01 y 02. La prueba del paso 9 comprueba que se ve en los 8 ríos. |
| Los ríos y los contornos de las comunidades se confunden visualmente. | Los contornos van atenuados y los ríos con un color de línea y un grosor propios. Se ajusta en el paso 6 con la imagen delante. |
| Con solo 8 elementos y 2 vertientes, el juego de vertiente se adivina por azar (50 %) y la medalla pierde sentido. | La medalla pide 3 intentos por río, así que el azar se reparte entre varios. Las respuestas de vertiente suman a la misma medalla del río. Si resulta demasiado fácil, se puede refinar en otra spec con más ríos o la vertiente Cantábrica. |
| Los nombres o la selección de ríos no coinciden con el libro de la usuaria. | Los nombres están solo en `data/rivers.js` y la lista es fácil de ajustar. La usuaria los revisa tras el paso 1. |
| `localStorage` desactivado o borrado. | Igual que en las SPEC 01 y 02: respaldo en memoria. La app sigue funcionando sin conservar el progreso. |

---

## Lo que **no** entra en esta spec

- Más ríos, afluentes y la vertiente Cantábrica.
- Cuencas hidrográficas como zonas pulsables y coloreado del mapa por vertiente.
- Lagos, embalses, humedales, deltas y desembocaduras.
- Longitud, nacimiento, ciudades que atraviesa u otros datos de cada río.
- Ríos de Canarias y Baleares.
- Mezclar ríos con relieve o con comunidades y provincias en una misma partida.
- Una medalla por tipo de juego o por vertiente.
- Zoom y desplazamiento del mapa, salvo que la prueba táctil lo exija.
- Modo offline o PWA, varios perfiles y tests automatizados de interfaz.

Cada una de estas cosas, si llega, va en su propia spec.
