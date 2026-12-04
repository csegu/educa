# Aprende España

Juego web para repasar sobre un mapa las **comunidades autónomas y provincias de España** su **relieve** (sistemas montañosos, submesetas, depresiones y picos) y los **ríos** con su vertiente. Pensado para una niña de 4.º de primaria: sin límite de tiempo, sin penalizaciones por fallar y con puntos, rachas y medallas.

Es una app estática en HTML + CSS + JavaScript puro: sin framework, sin servidor y sin paso de compilación.

## Cómo se usa

Abre `index.html` con doble clic (o publica la carpeta en cualquier hosting estático). No hace falta instalar nada.

### Temas

Al abrir la app eliges tema:

- **Comunidades y provincias:** el mapa político.
- **Ríos:** el relieve de la península con 8 ríos (Miño, Duero, Tajo, Guadiana, Guadalquivir, Ebro, Júcar y Segura), cinco de vertiente atlántica y tres de mediterránea. La lista es provisional y se ajusta editando `data/rivers.js`. Sin niveles: se pregunta todo junto.
- **Relieve:** un mapa de relieve con 15 elementos (11 sistemas montañosos, 2 submesetas y 2 depresiones) y 7 picos opcionales: Teide, Mulhacén, Aneto, Torre Cerredo, Almanzor, Moncayo y Peñalara. El menú tiene el interruptor **Incluir picos**, apagado cada vez que se abre la app. Apagado, los picos ni se preguntan ni cuentan para la medalla. El relieve no tiene niveles: se pregunta todo junto.

### Tipos de juego

| Juego | Qué hace |
| --- | --- |
| **¿Dónde está?** | Te dice un nombre y pulsas esa zona en el mapa. |
| **¿Cómo se llama?** | Resalta una zona con un contorno negro y eliges su nombre entre 4 opciones. |
| **¿A qué vertiente va este río?** | Solo en Ríos: resalta un río y eliges entre "Vertiente atlántica" y "Vertiente mediterránea". |

### Niveles y modos

- **Nivel (solo en comunidades y provincias):** comunidades, provincias o mezcla.
- **Partida rápida:** 10 preguntas (5 en Ríos) y un repaso de las falladas.
- **Completar el mapa:** todas las zonas del nivel, una vez cada una, y un repaso de las falladas.

### Puntos y medallas

- Cada acierto da **+10 puntos**, más **+2 por cada acierto previo en la racha** (con tope de +10). Fallar no resta.
- Cada comunidad puede ganar una medalla, calculada con sus respuestas acumuladas (la comunidad y sus provincias). El tema Relieve tiene **una sola medalla**, con todos los elementos salvo los picos (que cuentan solo si "Incluir picos" está encendido), y Ríos tiene otra con los 8 ríos (las respuestas de los tres juegos, también las de vertiente, suman al mismo río). En todos los casos:
  - Hay que haber preguntado cada elemento **al menos 3 veces**.
  - Bronce ≥ 60 % de aciertos, plata ≥ 80 %, oro ≥ 95 %.
- El progreso se guarda en el navegador (`localStorage`, clave `educa:v1:progress`). Si no está disponible, la app funciona igual, pero no conserva el progreso.

### Mapa

- Usa los botones **+ / − / ⌂** (o la rueda del ratón) para acercar el mapa y arrastra para moverte. Ayuda con las zonas pequeñas.
- Canarias va en un recuadro. Ceuta y Melilla están en su posición real sobre el norte de Marruecos, con un círculo marcador para poder pulsarlas.
- En el relieve, las siluetas de los sistemas montañosos y las llanuras son aproximadas y a veces se solapan (p. ej. los Montes de Toledo están dentro de la Submeseta Sur). Si pulsas donde hay varias, se marca la más pequeña, pero se da por buena la respuesta si la pregunta era por cualquiera de ellas. Los picos tienen un área de pulsación de al menos 44 px.
- En Ríos cada río tiene un trazo invisible, más ancho que la línea, de al menos 44 px en pantalla para pulsarlo con el dedo. Si pulsas donde hay dos ríos (Segura y Guadalquivir cerca de sus nacimientos), se marca el más corto, pero se da por buena la respuesta si la pregunta era por cualquiera.

## Estructura

```text
index.html             Pantallas + mapa SVG incrustado (zona generada, no editar a mano)
css/styles.css         Estilos (adaptable a tablet y móvil)
data/spain.js          Elementos y nombres del mapa político (aquí se corrigen los nombres)
data/relief.js         Elementos y nombres del relieve (22 elementos)
data/rivers.js         Ríos (8, de tipo "line") y vertientes; sus nombres se corrigen aquí
js/themes.js           Registro de temas: datos y mapa de cada uno
js/storage.js          Progreso en localStorage
js/medals.js           Cálculo de medallas (umbrales como constantes)
js/map.js              Interacción con el SVG: clics, resaltado, zoom
js/game.js             Motor de preguntas, sin DOM
js/ui.js               Pantallas y conexión con el motor
js/main.js             Arranque y comprobación de datos
assets/map.svg         Mapa político generado
assets/relief.svg      Mapa del relieve generado
assets/rivers.svg      Mapa de ríos generado
assets/relief*.jpg     Imágenes de relieve de fondo (península y Canarias)
assets/MAP-LICENSE.md  Origen y licencias de los datos y las imágenes del mapa
tools/build_map.py     Generador del mapa político
tools/build_relief_map.py  Generador del mapa del relieve
tools/build_rivers_map.py  Generador del mapa de ríos
tools/crop_relief.py   Recorta las imágenes de relieve de Natural Earth
tools/relief-preview.html  Vista previa para revisar las siluetas (generada)
tools/source/          Datos de origen: GeoJSON, imágenes, relief.json (siluetas y picos), rivers.geojson y rivers.json (ríos)
tools/smoke-test.js    Comprobaciones del motor, datos y medallas
specs/                 Especificaciones del proyecto
```

Los scripts son `<script>` clásicos, sin módulos ES ni `fetch`, para que la app funcione al abrirla con `file://`.

## Tareas habituales

### Corregir o añadir nombres

Edita solo `data/spain.js`. Cada elemento tiene una lista `names` con un nombre por lengua; se muestran todos los distintos, separados por " / ", con el castellano primero.

### Regenerar el mapa

Requiere Python 3 (solo biblioteca estándar):

```bash
python tools/build_map.py
```

Escribe `assets/map.svg` y lo inyecta en `index.html` entre `<!-- MAP:START -->` y `<!-- MAP:END -->`. Los ajustes (escala, ventana del mapa, tamaño del marcador de Ceuta y Melilla, colores) son constantes al principio del script.

### Regenerar el mapa del relieve y ajustar las siluetas

```bash
python tools/build_relief_map.py
```

Escribe `assets/relief.svg` y `tools/relief-preview.html`, e inyecta el SVG en `index.html` entre `<!-- RELIEF-MAP:START -->` y `<!-- RELIEF-MAP:END -->`. Las siluetas (en lon/lat) y las coordenadas de los picos están en `tools/source/relief.json`: se corrigen ahí, sin tocar código, y se vuelve a ejecutar el script. Para revisarlas, abre `tools/relief-preview.html` con doble clic (cada silueta con su color y el nombre al pasar el ratón).

Las imágenes de fondo son recortes de Natural Earth (dominio público). Para regenerarlas hay que descargar el raster original, que no está en el repositorio: ver `assets/MAP-LICENSE.md` y `tools/crop_relief.py`.

### Regenerar el mapa de ríos y ajustar los trazos

```bash
python tools/build_rivers_map.py
```

Escribe `assets/rivers.svg` e inyecta el SVG en `index.html` entre `<!-- RIVERS-MAP:START -->` y `<!-- RIVERS-MAP:END -->`. Los trazos salen de los ríos de Natural Earth (`tools/source/rivers.geojson`, dominio público) y la configuración de cada río está en `tools/source/rivers.json`:

- `ne_names` y `simplify`: qué tramos de Natural Earth se unen y cuánto se simplifican (en grados).
- `extend`: prolonga el trazo hasta la desembocadura cuando Natural Earth lo corta antes del mar (Guadalquivir, Tajo y Duero).
- `coords`: trazo a mano en lon/lat para los ríos que Natural Earth no trae (Júcar y Segura, aproximados).

Se corrigen ahí, sin tocar código, y se vuelve a ejecutar el script. Para revisar el resultado abre `assets/rivers.svg` con doble clic.

### Ajustar medallas y puntos

- Umbrales de medalla: `MEDAL_THRESHOLDS` y `MEDAL_MIN_SEEN` en `js/medals.js` (valen para los tres temas). Las medallas no se guardan, así que cambiarlos no obliga a migrar datos.
- Puntos y tamaño de la partida rápida: constantes al principio de `js/game.js` (`QUICK_QUESTIONS`, y `RIVERS_QUICK_QUESTIONS` para Ríos).

### Probar

```bash
node tools/smoke-test.js
```

Comprueba que hay 62 elementos políticos con sus zonas en el SVG, 22 de relieve y 8 ríos, que las 12 combinaciones políticas, las del relieve (con y sin picos) y las de ríos (donde, nombre y vertiente, rápida y completa) se comportan según la spec (tamaño de partida, repaso, opciones sin repetir), los puntos con racha y los umbrales de medalla, incluidas las de Relieve y Ríos. Ejecútalo desde la raíz del proyecto.

Para probar a mano en el navegador, abre `index.html` y revisa que la consola muestre "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…" y "Datos de los ríos correctos: 8 elementos…". Si quieres servirlo: `python -m http.server 8765`.

## Datos del mapa y licencias

Resumen (detalle en `assets/MAP-LICENSE.md`):

- Provincias: *click_that_hood* de Code for America, licencia MIT.
- Países vecinos, relieve de fondo y trazado de los ríos: Natural Earth, dominio público.

## Estado y especificaciones

Las especificaciones están en `specs/`. La spec 01 (motor y mapa político) está implementada, y la spec 02 (relieve) también. La spec 03 (ríos y vertientes) también. Quedan para specs futuras más ríos, afluentes y la vertiente Cantábrica, y otros tipos de juego.

Limitaciones conocidas:

- Las formas de Ceuta y Melilla vienen toscas del GeoJSON; el marcador circular compensa al pulsarlas.
- Los nombres y las siluetas del relieve no se han contrastado con el libro de texto de la usuaria, ni la lista de ríos.
- El Júcar y el Segura están dibujados a mano (Natural Earth no los trae) y son aproximados.
- No se ha probado con un dispositivo táctil real.
- No hay modo offline ni varios perfiles.
