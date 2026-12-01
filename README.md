# Aprende España

Juego web para repasar las **comunidades autónomas y provincias de España** sobre un mapa. Pensado para una niña de 4.º de primaria: sin límite de tiempo, sin penalizaciones por fallar y con puntos, rachas y medallas.

Es una app estática en HTML + CSS + JavaScript puro: sin framework, sin servidor y sin paso de compilación.

## Cómo se usa

Abre `index.html` con doble clic (o publica la carpeta en cualquier hosting estático). No hace falta instalar nada.

### Tipos de juego

| Juego | Qué hace |
| --- | --- |
| **¿Dónde está?** | Te dice un nombre y pulsas esa zona en el mapa. |
| **¿Cómo se llama?** | Resalta una zona con un contorno negro y eliges su nombre entre 4 opciones. |

### Niveles y modos

- **Nivel:** comunidades, provincias o mezcla.
- **Partida rápida:** 10 preguntas y un repaso de las falladas.
- **Completar el mapa:** todas las zonas del nivel, una vez cada una, y un repaso de las falladas.

### Puntos y medallas

- Cada acierto da **+10 puntos**, más **+2 por cada acierto previo en la racha** (con tope de +10). Fallar no resta.
- Cada comunidad puede ganar una medalla, calculada con sus respuestas acumuladas (la comunidad y sus provincias):
  - Hay que haber preguntado cada elemento **al menos 3 veces**.
  - Bronce ≥ 60 % de aciertos, plata ≥ 80 %, oro ≥ 95 %.
- El progreso se guarda en el navegador (`localStorage`, clave `educa:v1:progress`). Si no está disponible, la app funciona igual, pero no conserva el progreso.

### Mapa

- Usa los botones **+ / − / ⌂** (o la rueda del ratón) para acercar el mapa y arrastra para moverte. Ayuda con las zonas pequeñas.
- Canarias va en un recuadro. Ceuta y Melilla están en su posición real sobre el norte de Marruecos, con un círculo marcador para poder pulsarlas.

## Estructura

```text
index.html             Pantallas + mapa SVG incrustado (zona generada, no editar a mano)
css/styles.css         Estilos (adaptable a tablet y móvil)
data/spain.js          Elementos y nombres (aquí se corrigen los nombres)
js/storage.js          Progreso en localStorage
js/medals.js           Cálculo de medallas (umbrales como constantes)
js/map.js              Interacción con el SVG: clics, resaltado, zoom
js/game.js             Motor de preguntas, sin DOM
js/ui.js               Pantallas y conexión con el motor
js/main.js             Arranque y comprobación de datos
assets/map.svg         Mapa generado
assets/MAP-LICENSE.md  Origen y licencias de los datos del mapa
tools/build_map.py     Generador del mapa SVG
tools/source/          GeoJSON de origen (provincias y países vecinos)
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

### Ajustar medallas y puntos

- Umbrales de medalla: `MEDAL_THRESHOLDS` y `MEDAL_MIN_SEEN` en `js/medals.js`. Las medallas no se guardan, así que cambiarlos no obliga a migrar datos.
- Puntos: constantes al principio de `js/game.js`.

### Probar

```bash
node tools/smoke-test.js
```

Comprueba que hay 62 elementos con sus zonas en el SVG, que las 12 combinaciones de juego se comportan según la spec (tamaño de partida, repaso, opciones sin repetir), los puntos con racha y los umbrales de medalla. Ejecútalo desde la raíz del proyecto.

Para probar a mano en el navegador, abre `index.html` y revisa que la consola muestre "Datos correctos: 62 elementos…". Si quieres servirlo: `python -m http.server 8765`.

## Datos del mapa y licencias

Resumen (detalle en `assets/MAP-LICENSE.md`):

- Provincias: *click_that_hood* de Code for America, licencia MIT.
- Países vecinos: Natural Earth, dominio público.

## Estado y especificaciones

Las especificaciones están en `specs/`. La spec 01 (motor y mapa político) está implementada. Quedan para specs futuras el relieve, los ríos y otros tipos de juego.

Limitaciones conocidas:

- Las formas de Ceuta y Melilla vienen toscas del GeoJSON; el marcador circular compensa al pulsarlas.
- Los nombres no se han contrastado con el libro de texto de la usuaria.
- No hay modo offline ni varios perfiles.
