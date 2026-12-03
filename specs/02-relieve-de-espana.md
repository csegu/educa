# SPEC 02 — Relieve de España: sistemas montañosos, mesetas, depresiones y picos

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-01
> **Objetivo:** Un segundo tema de juego, "Relieve", en el que una niña de 4.º de primaria repasa sobre un mapa de relieve los sistemas montañosos, las submesetas y las depresiones de España (y, si quiere, los picos principales), con su propia medalla y progreso.

---

## Alcance

**Dentro:**

- Un segundo tema de juego, "Relieve", independiente del tema "Comunidades y provincias" de la SPEC 01. El menú inicial permite elegir tema.
- Una pantalla de mapa propia con tres capas:
  - Fondo: imagen de relieve de España con licencia libre, incrustada en el SVG (Canarias en su recuadro, también con relieve).
  - Medio: siluetas pulsables de cada elemento.
  - Encima: contornos de las comunidades, atenuados y no pulsables.
- 15 elementos de tipo zona:
  - 11 sistemas montañosos: Pirineos, Cordillera Cantábrica, Macizo Galaico, Montes de León, Montes Vascos, Sistema Ibérico, Sistema Central, Montes de Toledo, Sierra Morena, Sistemas Béticos y Cordillera Costero-Catalana.
  - 2 submesetas: Submeseta Norte y Submeseta Sur.
  - 2 depresiones: Depresión del Ebro y Depresión del Guadalquivir.
- 7 picos de tipo punto, opcionales: Teide, Mulhacén, Aneto, Torre Cerredo, Almanzor, Moncayo y Peñalara.
- Los dos tipos de juego de la SPEC 01 ("¿Dónde está X?" y "¿Cómo se llama esto?") y los dos modos (partida rápida y completar el mapa).
- Sin niveles: el relieve es una única lista de 15 elementos (sistemas, submesetas y depresiones se preguntan juntos). No hay selector de nivel.
- Interruptor "Incluir picos" en el menú, apagado por defecto. Apagado, los picos no se preguntan ni cuentan para la medalla; encendido, entran en ambas cosas.
- Si dos siluetas se solapan, la pulsación se asigna a la más pequeña.
- Una única medalla de "Relieve", con las reglas de la SPEC 01 (mínimo 3 intentos por elemento; bronce ≥ 60 %, plata ≥ 80 %, oro ≥ 95 %).
- Progreso del relieve guardado en `localStorage`, junto al de la SPEC 01.
- Nombres solo en castellano, en `data/relief.js`, para que la usuaria los revise.
- Motor ampliado para el tipo `point`. El tipo `line` sigue sin implementarse.

**Fuera de alcance (para specs futuras):**

- Ríos y vertientes (SPEC 03), incluido el tipo `line`.
- Costas, islas, cabos y golfos.
- Más picos, volcanes y otras montañas.
- Información asociada: altitud, comunidades que atraviesa o roca. Solo se pregunta el nombre y la ubicación.
- Mezclar relieve con comunidades y provincias en una misma partida.
- Una medalla por tipo de relieve.
- Zoom y desplazamiento del mapa, salvo que la prueba táctil lo exija.
- Alinear la lista con el índice exacto del libro. La revisa la usuaria.
- Modo offline o PWA, varios perfiles y tests automatizados, igual que en la SPEC 01.

---

## Modelo de datos

### Datos fijos: `data/relief.js`

Se crea un fichero nuevo con el array `RELIEF`, paralelo a `ELEMENTS` y con la misma forma. `ELEMENTS` (`data/spain.js`) no cambia. Los ids llevan prefijo propio y no chocan con los de la SPEC 01.

```js
const RELIEF = [
  {
    id: "sist-pirineos",
    type: "zone",
    kind: "sistema",                 // "sistema" | "submeseta" | "depresion" | "pico"
    levels: ["relieve"],             // "relieve" | "pico"
    parentId: null,
    svgId: "sist-pirineos",
    names: [{ lang: "es", text: "Pirineos" }]
  },
  {
    id: "sub-norte",
    type: "zone",
    kind: "submeseta",
    levels: ["relieve"],             // sistemas, submesetas y depresiones, un único conjunto
    parentId: null,
    svgId: "sub-norte",
    names: [{ lang: "es", text: "Submeseta Norte" }]
  },
  {
    id: "pico-aneto",
    type: "point",                   // primer elemento de tipo "point"
    kind: "pico",
    levels: ["pico"],
    parentId: "sist-pirineos",       // sistema en el que está; el Teide, null
    svgId: "pico-aneto",
    names: [{ lang: "es", text: "Aneto" }]
  }
];
```

Ids previstos, 22 en total:

- **Sistemas (11):** `sist-pirineos`, `sist-cantabrica`, `sist-macizo-galaico`, `sist-montes-de-leon`, `sist-montes-vascos`, `sist-iberico`, `sist-central`, `sist-montes-de-toledo`, `sist-sierra-morena`, `sist-beticos`, `sist-costero-catalana`.
- **Submesetas (2):** `sub-norte`, `sub-sur`.
- **Depresiones (2):** `dep-ebro`, `dep-guadalquivir`.
- **Picos (7):** `pico-teide`, `pico-mulhacen`, `pico-aneto`, `pico-torre-cerredo`, `pico-almanzor`, `pico-moncayo`, `pico-penalara`.

### Temas

Un registro nuevo permite al motor y a la interfaz elegir el conjunto de datos y el mapa sin tocar `ELEMENTS`.

```js
const THEMES = {
  politico: { label: "Comunidades y provincias", elements: ELEMENTS, mapId: "map" },          // el SVG político conserva su id de la SPEC 01
  relieve:  { label: "Relieve",                  elements: RELIEF,   mapId: "map-relieve" }
};
```

### SVG del relieve (en `index.html`, generado con `tools/build_relief_map.py`)

```text
<svg id="map-relieve">
  <image class="relief-base" ...>        fondo de relieve de la península y otro para el recuadro de Canarias
  <g class="relief-zones">               <path class="zone" id="sist-..." | "sub-..." | "dep-...">
  <g class="relief-points">              <g class="point" id="pico-..."> (punto visible + círculo invisible más grande para el dedo)
  <g class="outlines">                   contornos de las comunidades, sin id, pointer-events: none, atenuados
</svg>
```

### Estado de la partida (en memoria)

Se añaden dos campos al objeto `game` de la SPEC 01. `kind`, `level`, `mode`, `queue`, `retry`, etc. no cambian.

```js
const game = {
  // ...campos de la SPEC 01...
  theme: "politico",        // "politico" | "relieve"
  includePeaks: false       // solo se usa en el tema "relieve"
};
```

En el tema `relieve` no hay selección de nivel: `level` vale siempre `"relieve"` y se pregunta el conjunto de los 15 elementos que no son picos. Los picos se añaden solo si `includePeaks` es `true`. No hay nivel "pico".

### Progreso guardado

No cambia el formato. Se mantienen la clave `educa:v1:progress` y `version: 1`. Las respuestas del relieve se guardan en `elements` con sus ids, que no colisionan con los de la SPEC 01. Los puntos y la racha de `stats` son compartidos entre ambos temas. No hace falta migrar porque solo se añaden claves.

El interruptor "Incluir picos" no se guarda: se restablece a apagado cada vez que se abre la app.

### Convenciones

- Prefijos de id: `sist-`, `sub-`, `dep-` y `pico-`, en minúsculas y sin tildes.
- El `svgId` de cada elemento de `RELIEF` debe existir en `#map-relieve`, y viceversa. `checkData()` pasa a validar también este mapa.
- Las pulsaciones que caen en varias siluetas se resuelven eligiendo la de menor área.
- La medalla de "Relieve" se calcula con todos los elementos de `RELIEF` salvo los de `kind: "pico"`, que solo cuentan si `includePeaks` es `true`. Mismos umbrales y mínimo de 3 intentos que en la SPEC 01.
- Puntos y racha: iguales que en la SPEC 01.

---

## Plan de implementación

Ficheros nuevos o modificados:

```text
data/relief.js                     # NUEVO: RELIEF (22 elementos)
js/themes.js                       # NUEVO: THEMES (politico, relieve)
tools/build_relief_map.py          # NUEVO: genera el SVG del relieve (reutiliza project_main de build_map.py)
tools/source/relief.json           # NUEVO: polígonos (lon/lat) de las 15 zonas, coordenadas de los 7 picos y límites geográficos de las imágenes
tools/source/relief.jpg            # NUEVO: imagen de relieve original de la península
tools/source/relief-canarias.jpg   # NUEVO: relieve de Canarias, de la misma fuente o de una de estilo equivalente
assets/relief.jpg                  # NUEVO: imagen de fondo optimizada de la península
assets/relief-canarias.jpg         # NUEVO: imagen optimizada para el recuadro de Canarias
assets/relief.svg                  # NUEVO: copia generada del SVG del relieve
assets/MAP-LICENSE.md              # se amplía con el origen y la licencia de las imágenes
index.html                         # + bloque RELIEF-MAP:START/END (generado), pantallas y orden de scripts
css/styles.css                     # estilos de zonas de relieve, picos y contornos atenuados
js/game.js                         # acepta theme e includePeaks
js/medals.js                       # medalla de Relieve
js/map.js                          # mapa activo seleccionable, puntos y resolución de solapes
js/ui.js, js/main.js               # elección de tema, menú de relieve, validación de datos
tools/smoke-test.js                # se amplía con el tema relieve
```

Orden de carga: `data/spain.js`, `data/relief.js`, `js/themes.js`, `storage`, `medals`, `map`, `game`, `ui`, `main`. Siguen siendo `<script>` clásicos.

1. **Datos y temas.** Crear `data/relief.js` con los 22 elementos y sus nombres, y `js/themes.js` con `THEMES`. Enlazar ambos en `index.html`. Prueba: la app política se comporta igual, `node tools/smoke-test.js` sigue sin `FAIL`, y en consola `RELIEF.length === 22` y `THEMES.relieve.elements === RELIEF`.
2. **Motor con tema.** En `game.js`, aceptar `theme` e `includePeaks` y construir la cola desde `THEMES[theme].elements`. El conjunto base son los 15 elementos que no son picos, y los picos solo entran si `includePeaks` es `true`. Prueba: ampliar `smoke-test.js` con las 4 combinaciones del relieve (2 juegos × 2 modos), con y sin picos, y comprobar tamaños de cola (15, y 22 con picos), sin duplicados.
3. **Medalla de Relieve.** En `medals.js`, calcular la medalla del relieve (mínimo 3 intentos, 60/80/95 %), con los picos solo si `includePeaks` es `true`. Prueba: `smoke-test.js` con progreso simulado: sin medalla, bronce, plata y oro, y un pico sin visitar no afecta a la medalla con el interruptor apagado.
4. **Fuente del relieve.** Elegir una imagen de relieve con licencia libre (Wikimedia Commons) que cubra la península y Canarias con el mismo estilo de sombreado, en proyección equirrectangular o convertible a ella. Guardar el original de la península en `tools/source/relief.jpg` y el de Canarias en `tools/source/relief-canarias.jpg` (puede ser un recorte de la misma fuente). Anotar en `relief.json` los límites geográficos de cada imagen y ampliar `assets/MAP-LICENSE.md`. Prueba: los ficheros existen, la licencia está documentada, y las dos imágenes optimizadas (`assets/relief.jpg` y `assets/relief-canarias.jpg`) pesan 700 KB o menos entre las dos.
5. **Mapa base del relieve.** Crear `tools/build_relief_map.py`: coloca cada imagen según sus límites (la de la península con `project_main`, la de Canarias dentro del recuadro de Canarias de `build_map.py`), dibuja los contornos atenuados de las comunidades (reutilizando el GeoJSON de `build_map.py`) y escribe el bloque `RELIEF-MAP` en `index.html` y `assets/relief.svg`. Prueba: servir la carpeta, quitar `hidden` del mapa desde la consola y comprobar que los contornos de la costa coinciden con el relieve, tanto en la península como en Canarias.
6. **Siluetas de los sistemas montañosos.** Dibujar en `relief.json` los 11 polígonos aproximados y generarlos como `<path class="zone">`. Prueba: los 11 `svgId` existen en el SVG y cada silueta cubre su cordillera sobre el relieve.
7. **Siluetas de submesetas y depresiones, picos y Canarias.** Añadir los 4 polígonos y los 7 picos (`<g class="point">` con punto visible y círculo invisible más grande), con el Teide sobre el relieve del recuadro de Canarias. Prueba: los 22 `svgId` existen en el SVG, y `checkData()` valida el mapa del relieve con el mensaje "Datos del relieve correctos: 22 elementos…".
8. **Mapa interactivo del relieve.** Generalizar `map.js` para elegir el mapa activo, resaltar puntos con un anillo y resolver pulsaciones solapadas eligiendo la silueta de menor área. Prueba: pulsar cada elemento imprime su nombre en consola, y una pulsación en una zona común a una submeseta y una cordillera devuelve la cordillera.
9. **Elección de tema y menú del relieve.** En `ui.js`, pantalla inicial con los dos temas. El menú del relieve ofrece tipo de juego, modo e interruptor "Incluir picos", apagado por defecto. Prueba: cada una de las 8 combinaciones (tipo de juego × modo × picos) arranca el motor con la configuración correcta en consola.
10. **Juegos con relieve.** Conectar "¿Dónde está X?" y "¿Cómo se llama esto?" con el relieve: el texto de la pregunta usa el tipo ("el pico", "el sistema"), los distractores son primero del mismo `kind` y los picos se resaltan con anillo. Prueba: jugar 10 preguntas de cada juego, con picos y sin ellos, y comprobar 4 opciones distintas y feedback correcto, y que el resaltado se ve sobre el relieve en todos los elementos.
11. **Progreso y medalla de Relieve.** En la pantalla de progreso, mostrar la medalla de Relieve, el porcentaje y el estado por elemento. Prueba: con progreso simulado en `localStorage` se ven "sin medalla", bronce, plata y oro, y el progreso de los dos temas se conserva tras recargar.
12. **Adaptación táctil.** Ajustar `styles.css` para que los picos tengan un área de pulsación de al menos 44 px y que el menú y el mapa del relieve se vean bien en 768 y 1280 px. Prueba: jugar una partida completa en el emulador táctil, sin scroll horizontal.
13. **Documentación.** Actualizar `README.md` y `CLAUDE.md` con el tema "Relieve", `data/relief.js`, `js/themes.js` y `build_relief_map.py`. Prueba: `node tools/smoke-test.js` termina sin `FAIL` y la consola dice "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…".

---

## Criterios de aceptación

**Arranque y datos**

- [x] Al abrir `index.html` con doble clic (`file://`) la app carga sin errores en la consola, y la imagen de relieve se muestra en el mapa del relieve.
- [x] La consola muestra "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…".
- [x] `RELIEF` tiene 22 entradas (11 sistemas, 2 submesetas, 2 depresiones y 7 picos), y el `svgId` de cada una existe en `#map-relieve`.
- [x] La app política de la SPEC 01 funciona igual que antes, y `node tools/smoke-test.js` termina sin ningún `FAIL`.
- [x] Existen `assets/relief.jpg` y `assets/relief-canarias.jpg`, ambas con origen y licencia anotados en `assets/MAP-LICENSE.md`, y su peso conjunto es de 700 KB o menos.

**Mapa del relieve**

- [x] El mapa muestra el relieve de la península y el recuadro de Canarias, también con relieve.
- [x] Los contornos de las comunidades se ven atenuados sobre el relieve y no responden a pulsaciones.
- [x] Los 7 picos aparecen como puntos y el Teide está en el recuadro de Canarias.
- [x] Pulsar una zona o un pico del relieve devuelve su elemento.
- [x] En una pulsación que cae en varias siluetas, gana la de menor área (p. ej. una cordillera gana a la submeseta que la rodea).
- [x] Si la pulsación cae en varias siluetas y la pregunta es por cualquiera de ellas, se da por acertada (p. ej. al preguntar por la Submeseta Sur, pulsar en los Montes de Toledo, que están dentro, es correcto). La resaltada al pasar el ratón es la de menor área.

**Menú**

- [x] El menú inicial permite elegir entre los temas "Comunidades y provincias" y "Relieve".
- [x] El menú del relieve permite elegir tipo de juego (2) y modo (2), sin selector de nivel, y las 4 combinaciones arrancan una partida.
- [x] El interruptor "Incluir picos" está apagado al abrir la app, y vuelve a estar apagado tras recargar la página.

**Partidas**

- [x] Con picos apagados se preguntan los 15 elementos (11 sistemas, 2 submesetas y 2 depresiones) y ningún pico.
- [x] Con picos encendidos se añaden los 7 picos (22 en total).
- [x] Una partida rápida hace exactamente 10 preguntas sin repetir elemento, más una ronda de repaso si hay fallos.
- [x] Una partida de "completar el mapa" pregunta cada elemento del conjunto exactamente una vez y muestra el contador "n/total".
- [x] En "¿Cómo se llama esto?" aparecen 4 opciones distintas, con la correcta una sola vez, y los distractores son del mismo tipo (`kind`) que la respuesta siempre que haya suficientes.
- [x] Un pico preguntado se resalta con un anillo y se puede pulsar con dedo en una pantalla de 768 px de ancho (área de pulsación de al menos 44 px).
- [x] Puntos, racha, feedback de acierto y fallo, y repaso de fallos funcionan igual que en la SPEC 01.
- [x] Ninguna partida tiene límite de tiempo.

**Progreso y medalla**

- [x] Tras responder en el relieve, `localStorage["educa:v1:progress"]` conserva `version: 1` y contiene el `seen` y `correct` del elemento con su id (`sist-…`, `sub-…`, `dep-…` o `pico-…`).
- [x] Al recargar, el progreso del relieve y el de la SPEC 01 se conservan.
- [x] La medalla de Relieve no se concede si algún elemento tiene menos de 3 intentos.
- [x] Con todos los elementos con 3 o más intentos, la medalla es bronce con ≥ 60 %, plata con ≥ 80 % y oro con ≥ 95 %.
- [x] Con picos apagados, un pico sin intentos no impide la medalla. Con picos encendidos, sí.
- [x] Si `localStorage` no está disponible, la app sigue funcionando sin errores.

**Adaptación e idioma**

- [x] Se puede jugar una partida completa del relieve con táctil a 768 px y con ratón a 1280 px, sin scroll horizontal.
- [x] Todos los textos visibles están en español de España.

> **Nota de verificación:** los criterios se han comprobado con `node tools/smoke-test.js`, con partidas jugadas en Chrome sin interfaz (768 y 1280 px, con eventos táctiles emulados, sin scroll horizontal) y con la consola de `index.html` abierto por `file://`. La prueba en un dispositivo táctil real queda pendiente. Los nombres y las siluetas del relieve los revisa la usuaria.

---

## Decisiones

**Alcance y reparto**

- **Sí:** el relieve es un tema aparte, con su propio mapa, menú y medalla. Las cordilleras cruzan varias comunidades y mezclarlas con provincias haría las partidas y las medallas confusas.
- **No:** mezclar relieve y comunidades en una misma partida. Si hiciera falta, iría en otra spec.
- **Sí:** incluir mesetas y depresiones junto a los sistemas montañosos, porque en 4.º se estudian juntos. Las mesetas se nombran como las estudian ("Submeseta Norte" y "Submeseta Sur").
- **Sí:** separar Macizo Galaico y Montes de León, y añadir los Montes Vascos, por indicación de la usuaria, que los estudia como elementos independientes.
- **Sí:** 7 picos como opcionales. Solo han visto el Teide, así que por defecto no se preguntan.
- **No:** más picos, volcanes, costas, islas, cabos ni golfos. Entrarían en otra spec.

**Modelo de datos**

- **Sí:** un array `RELIEF` en `data/relief.js`, paralelo a `ELEMENTS`, y un registro `THEMES` en `js/themes.js`. No se toca `ELEMENTS`, y el motor elige el conjunto según el tema.
- **No:** añadir un campo `theme` a los 62 elementos existentes. Obligaría a editar `data/spain.js` sin necesidad.
- **Sí:** las cordilleras son `type: "zone"` (siluetas), y los picos, `type: "point"`. Una silueta es fácil de pulsar con el dedo y no requiere un tipo nuevo. Solo se estrena `point`.
- **No:** `type: "line"` para las cordilleras. Una línea fina es difícil de pulsar. `line` queda para los ríos de la SPEC 03.
- **Sí:** sistemas, submesetas y depresiones se preguntan juntos, sin niveles. Son pocos (4 mesetas y depresiones frente a 11 sistemas) y una categoría propia no tendría sentido; por indicación de la usuaria.
- **Sí:** el interruptor `includePeaks` es un campo aparte del nivel, no un nivel propio. Se aplica sobre el conjunto de 15.

**Mapa**

- **Sí:** imagen de relieve de fondo, con siluetas pulsables encima y contornos de comunidades atenuados por encima de todo. Se ve el relieve real y hay zonas pulsables.
- **No:** usar solo la imagen sin siluetas. Una imagen de píxeles no tiene zonas separadas que se puedan pulsar.
- **No:** fondo de colores hipsométricos dibujado a mano. Queda como plan B si no se encuentra una imagen libre.
- **Sí:** Canarias también con relieve, con su propia imagen, para que el recuadro sea coherente con el resto.
- **Sí:** la imagen es un fichero aparte (`assets/relief.jpg`), enlazado con ruta relativa. Funciona con `file://`.
- **No:** incrustar la imagen en base64 en `index.html`. Lo haría pesado y difícil de mantener.
- **Sí:** cuando una pulsación cae en varias siluetas, gana la de menor área. Es la que se marca al pasar el ratón y la que se nombra si la respuesta es un fallo. Pero se da por buena la respuesta si la pregunta era por cualquiera de las siluetas que contienen el punto, porque la región mayor también abarca esa zona. Idem con un pico: si se pulsa un pico, también cuentan las zonas que lo contienen.
- **Sí:** las siluetas son aproximadas, se definen en `tools/source/relief.json` (lon/lat) y el SVG se genera con `tools/build_relief_map.py`, igual que el mapa político. Se corrigen editando datos, no código.

**Juego y progreso**

- **Sí:** los mismos dos tipos de juego y dos modos que en la SPEC 01, sin niveles en el relieve.
- **Sí:** una única medalla de "Relieve", con los umbrales y el mínimo de 3 intentos de la SPEC 01.
- **No:** una medalla por tipo (sistemas, mesetas y depresiones, picos). Se puede refinar más adelante.
- **Sí:** misma clave `educa:v1:progress` y `version: 1`. Solo se añaden ids nuevos a `elements`, sin colisión y sin migración.
- **Sí:** puntos y racha compartidos entre temas, para mantener `stats` sin cambios.
- **No:** guardar el interruptor "Incluir picos". Se reinicia apagado cada vez que se abre la app, para que no se quede encendido sin querer.
- **Sí:** sin límite de tiempo y el fallo no resta puntos, como en la SPEC 01.

**Idioma y contenido**

- **Sí:** nombres solo en castellano, en `data/relief.js`. Ningún elemento tiene un nombre cooficial que se estudie.
- **Sí:** la lista la propone Claude y la revisa la usuaria, como en la SPEC 01. No se ha contrastado con el libro.

**Calidad**

- **Sí:** verificación con `node tools/smoke-test.js` (ampliado con el tema relieve), los "Prueba:" de cada paso y los criterios de aceptación.
- **No:** tests automatizados de interfaz.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| No hay una imagen de relieve libre que cubra la península y Canarias con el mismo estilo. | El paso 4 se resuelve antes de dibujar nada. Si la fuente cubre solo la península, se busca otra para Canarias y se igualan paleta y sombreado, o se recorta de una fuente global. Plan B: fondo de colores hipsométricos dibujado a mano, sin imagen. Origen y licencia en `assets/MAP-LICENSE.md`. |
| La imagen no está en proyección equirrectangular y no encaja con el mapa político. | Se reproyecta antes de guardarla en `tools/source/`. El paso 5 comprueba la coincidencia de costas, y si no coincide, no se avanza. |
| La imagen pesa demasiado y el mapa tarda en cargar. | Límite de 700 KB entre las dos imágenes, comprobado en el paso 4. Se reduce resolución o calidad JPEG. |
| Las siluetas aproximadas no se parecen a las cordilleras reales, o la usuaria no las reconoce. | Los polígonos están en `tools/source/relief.json` (lon/lat), así que se corrigen sin tocar código y se regenera con el script. La usuaria los revisa tras el paso 6. |
| Zonas pequeñas o estrechas (Montes Vascos, Montes de León, Peñalara) son difíciles de pulsar con el dedo. | Los picos tienen un círculo de pulsación invisible de al menos 44 px. Si una silueta pequeña sigue siendo difícil, el paso 12 permite ampliar su área de pulsación con un trazo invisible o añadir zoom. |
| Las siluetas de una submeseta y de la cordillera que la rodea se solapan y la pulsación va a la equivocada. | Gana la silueta de menor área (paso 8), con una prueba específica en ese paso. |
| Los picos pueden quedar tapados por la silueta del sistema en el que están. | Los puntos se dibujan en una capa por encima de las siluetas, y la prueba del paso 8 comprueba que cada uno responde. |
| Los nombres o la selección de elementos no coinciden con el libro de la usuaria. | Los nombres están solo en `data/relief.js` y la lista de elementos es fácil de ajustar. La usuaria los revisa tras el paso 1. |
| Un mapa con relieve y contornos hace difícil ver la zona resaltada en las preguntas. | Las zonas resaltadas se dibujan en capas `.hl-layer` con contorno negro, como en la SPEC 01. La prueba del paso 10 comprueba que se ve sobre el relieve en todos los elementos. |
| `localStorage` desactivado o borrado. | Igual que en la SPEC 01: respaldo en memoria. La app sigue funcionando sin conservar el progreso. |

---

## Lo que **no** entra en esta spec

- Ríos y vertientes (SPEC 03), incluido el tipo `line`.
- Costas, islas, cabos y golfos.
- Más picos, volcanes y otras montañas.
- Altitud, comunidades que atraviesa u otros datos de cada elemento.
- Mezclar relieve con comunidades y provincias en una misma partida.
- Una medalla por tipo de relieve.
- Zoom y desplazamiento del mapa, salvo que la prueba táctil lo exija.
- Modo offline o PWA, varios perfiles y tests automatizados de interfaz.

Cada una de estas cosas, si llega, va en su propia spec.
