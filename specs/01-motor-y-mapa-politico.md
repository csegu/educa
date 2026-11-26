# SPEC 01 — Motor de juego y mapa político de España

> **Estado:** Implementada (2 criterios pendientes de comprobar a mano)
> **Depende de:** —
> **Fecha:** 2026-11-26
> **Objetivo:** Una app web (HTML + CSS + JS) en la que una niña de 4.º de primaria repasa, jugando, las comunidades autónomas y provincias de España sobre un mapa SVG, con puntos, medallas y progreso guardado.

---

## Alcance

**Dentro:**

- App web estática en HTML + CSS + JavaScript puro, sin framework, sin servidor y sin paso de compilación. Funciona abriendo `index.html` o publicada en cualquier hosting estático.
- Diseño adaptable para tablet y ordenador, con ratón y táctil. Puede requerir internet; no se exige modo offline.
- Mapa SVG de España con comunidades autónomas y provincias, con Canarias, Baleares, Ceuta y Melilla incluidas (Canarias en un recuadro aparte; Ceuta y Melilla en su posición real, sobre el norte de Marruecos y con un marcador para poder pulsarlas). El SVG se busca con licencia libre (p. ej. Wikimedia Commons) y se adapta; la usuaria podrá corregirlo después.
- Datos de nombres en un fichero aparte, con nombre oficial en cada lengua cuando haya más de una (p. ej. "Comunidad Valenciana / Comunitat Valenciana").
- Dos tipos de juego:
  - **¿Dónde está X?** El juego da un nombre y ella pulsa la zona en el mapa.
  - **¿Cómo se llama esto?** Se resalta una zona y elige entre 4 opciones.
- Tres niveles de dificultad en cada tipo de juego: solo comunidades, solo provincias o mezcla.
- Dos modos de partida:
  - **Partida rápida:** 10 preguntas, más una ronda final que repite las falladas.
  - **Completar el mapa:** se pregunta una vez cada elemento del nivel elegido, hasta cubrir todo el mapa.
- Si falla, se muestra la respuesta correcta resaltada y ese elemento se repite más tarde en la sesión.
- Puntos por acierto y racha de aciertos seguidos dentro de la partida. Sin límite de tiempo.
- Medalla bronce, plata u oro por comunidad dominada, según el porcentaje de aciertos acumulado.
- Un único perfil, sin nombre ni cuentas, con el progreso guardado en `localStorage`.
- Interfaz en español de España.
- Motor preparado para elementos de distinto tipo (zona, línea, punto), pero solo se implementa el tipo zona.

**Fuera de alcance (para specs futuras):**

- Relieve: cordilleras, sierras, montañas (SPEC 02).
- Ríos y vertientes (SPEC 03).
- Otros tipos de juego: arrastrar nombres al mapa, puzle, contrarreloj.
- Varios perfiles, cuentas de usuario, sincronización en la nube o servidor.
- Modo offline o app instalable (PWA).
- Capitales, banderas y otros datos de las comunidades.
- Otras asignaturas o temáticas.
- Alinear el contenido con el índice exacto de Revuela. De momento solo se cubren comunidades y provincias; el ajuste fino se hará con la revisión de la usuaria.

---

## Modelo de datos

### Datos fijos: `data/spain.js`

Cada zona del mapa es un único elemento. Una comunidad uniprovincial (Madrid, Asturias, Cantabria, La Rioja, Murcia, Navarra, Baleares) no duplica su provincia: es un solo elemento que cuenta en los dos niveles.

```js
const ELEMENTS = [
  {
    id: "ccaa-valencia",                 // identificador único y estable
    type: "zone",                        // "zone" ahora; "line" y "point" en specs futuras
    levels: ["ccaa"],                    // niveles en los que se pregunta
    parentId: null,                      // id de la comunidad si es una provincia
    svgId: "ccaa-valencia",              // id del elemento <path>/<g> en el SVG
    names: [
      { lang: "es", text: "Comunidad Valenciana" },
      { lang: "va", text: "Comunitat Valenciana" }
    ]
  },
  {
    id: "prov-alicante",
    type: "zone",
    levels: ["provincia"],
    parentId: "ccaa-valencia",
    svgId: "prov-alicante",
    names: [
      { lang: "es", text: "Alicante" },
      { lang: "va", text: "Alacant" }
    ]
  },
  {
    id: "ccaa-madrid",
    type: "zone",
    levels: ["ccaa", "provincia"],       // uniprovincial: cuenta en ambos niveles
    parentId: null,
    svgId: "ccaa-madrid",
    names: [{ lang: "es", text: "Comunidad de Madrid" }]
  }
];
```

Ceuta y Melilla se modelan como elementos de nivel `"ccaa"` (ciudades autónomas, sin provincias).

### Estado de la partida (en memoria, no se guarda)

```js
const game = {
  kind: "where",            // "where" (¿dónde está X?) | "name" (¿cómo se llama esto?)
  level: "ccaa",            // "ccaa" | "provincia" | "mixed"
  mode: "quick",            // "quick" (10 preguntas + repaso) | "complete" (todo el mapa)
  queue: [],                // ids pendientes de preguntar
  retry: [],                // ids fallados, a repetir después
  currentId: null,
  score: 0,
  streak: 0,
  bestStreak: 0
};
```

### Progreso guardado: `localStorage`, clave `educa:v1:progress`

```js
{
  version: 1,
  elements: {
    "prov-alicante": { seen: 7, correct: 5, lastSeen: "2026-11-26" }
  },
  stats: { totalScore: 340, bestStreak: 8, gamesPlayed: 12 }
}
```

### Convenciones

- Los ids usan los prefijos `ccaa-` y `prov-`, en minúsculas y sin tildes.
- Las medallas **no se guardan**: se calculan a partir de `elements`.
- Medalla de una comunidad: se consideran la propia comunidad y sus provincias. Solo se concede si todos esos elementos se han preguntado al menos 3 veces. Entonces, según el % de aciertos acumulado: bronce ≥ 60 %, plata ≥ 80 %, oro ≥ 95 %.
- Puntos: +10 por acierto, más un bonus de +2 por cada acierto previo en la racha, con tope de +10. Los fallos no restan puntos.
- Un elemento sin entrada en `elements` se considera "no visto" (`seen: 0`).

---

## Plan de implementación

Ficheros previstos:

```text
index.html            # estructura de pantallas + SVG del mapa inline
css/styles.css
data/spain.js         # ELEMENTS (modelo de datos)
js/storage.js         # lectura/escritura de localStorage
js/medals.js          # cálculo de medallas
js/map.js             # interacción con el SVG
js/game.js            # motor de preguntas, sin DOM
js/ui.js              # pantallas y conexión con el motor
js/main.js            # arranque
assets/MAP-LICENSE.md # origen y licencia del SVG
```

Se cargan con `<script>` clásicos, sin módulos ES: los módulos y `fetch` no funcionan al abrir `index.html` con doble clic (`file://`). Por la misma razón, el SVG va incrustado en `index.html`.

1. **Esqueleto.** Crear `index.html`, `css/styles.css` y `js/main.js` con una pantalla de inicio vacía y los `<script>` enlazados. Prueba: abrir `index.html`, ver el título y la consola sin errores.
2. **Mapa SVG.** Buscar un SVG de España con licencia libre que incluya provincias, adaptarlo (Canarias en un recuadro; Ceuta y Melilla en su posición real con marcador, sobre el norte de Marruecos), ponerle ids con prefijos `ccaa-` y `prov-`, incrustarlo en `index.html` y anotar origen y licencia en `assets/MAP-LICENSE.md`. Prueba: ver el mapa completo y que cada zona se distingue.
3. **Datos de comunidades.** Crear `data/spain.js` con las 19 entradas de nivel `ccaa` (17 comunidades + Ceuta y Melilla), con nombres bilingües donde corresponda. Prueba: una comprobación temporal en consola confirma que cada `svgId` existe en el DOM.
4. **Datos de provincias.** Añadir las 43 provincias de comunidades pluriprovinciales y marcar las 7 uniprovinciales con `levels: ["ccaa", "provincia"]`. Prueba: la misma comprobación en consola; `ELEMENTS.length === 62`.
5. **Interacción con el mapa.** Crear `js/map.js` con `highlight(id, estado)`, `clearHighlights()` y `onZoneClick(callback)`. Prueba: al pulsar una zona, la consola imprime su nombre; se resalta con ratón y con táctil.
6. **Persistencia.** Crear `js/storage.js` con `loadProgress()`, `saveProgress()` y `recordAnswer(id, correct)`, con la clave `educa:v1:progress` y respaldo en memoria si `localStorage` falla. Prueba: registrar respuestas desde la consola, recargar y comprobar que se conservan.
7. **Motor de juego.** Crear `js/game.js` sin DOM: construir la cola según `level` y `mode`, responder, puntuación con racha, ronda de repaso de fallos y fin de partida. Prueba: simular una partida completa desde la consola y comprobar puntos y colas.
8. **Menú de partida.** En `ui.js`, pantalla para elegir tipo de juego, nivel y modo, que arranca el motor. Prueba: cada combinación muestra su configuración en consola.
9. **Juego "¿Dónde está X?".** Mostrar el nombre bilingüe, recibir el clic en el mapa, dar feedback (acierto en verde; fallo en rojo con la zona correcta resaltada), actualizar puntos y racha. Prueba: jugar 10 preguntas en modo rápido.
10. **Juego "¿Cómo se llama esto?".** Resaltar la zona y ofrecer 4 opciones, con distractores del mismo nivel y, si es posible, de la misma comunidad. Prueba: jugar 10 preguntas y comprobar que no hay opciones repetidas ni la correcta duplicada.
11. **Fin de partida y modo completo.** Pantalla final con puntos, mejor racha y repaso de fallos; en modo "completar el mapa", contador "n/total" y pregunta única por elemento. Prueba: terminar una partida de cada modo.
12. **Medallas y progreso.** Crear `js/medals.js` y una pantalla de progreso con la medalla de cada comunidad y el porcentaje de aciertos. Prueba: con datos de progreso simulados en `localStorage`, se muestran bronce, plata, oro y "sin medalla" según los umbrales.
13. **Adaptación a tablet y móvil.** Ajustar `styles.css` para pantallas táctiles (zonas de pulsación, mapa escalable, botones grandes). Prueba: abrir en el emulador de dispositivos del navegador con tamaño de tablet y de móvil, y jugar una partida.

---

## Criterios de aceptación

**Arranque y mapa**

- [ ] Al abrir `index.html` con doble clic (`file://`) la app carga sin errores en la consola del navegador.
- [x] El mapa muestra las 17 comunidades autónomas, Ceuta y Melilla, y las 50 provincias, con Canarias en un recuadro aparte y Ceuta y Melilla en su posición real, sobre el norte de Marruecos.
- [x] `ELEMENTS` tiene 62 entradas, y el `svgId` de cada una existe en el DOM.
- [x] Todas las comunidades con otra lengua oficial muestran ambos nombres (p. ej. "Comunidad Valenciana / Comunitat Valenciana").
- [x] Existe `assets/MAP-LICENSE.md` con el origen y la licencia del SVG.

**Menú y partidas**

- [x] El menú permite elegir tipo de juego (2), nivel (3) y modo (2), y las 12 combinaciones arrancan una partida.
- [x] Una partida rápida hace exactamente 10 preguntas, sin repetir elemento, más una ronda de repaso si hay fallos.
- [x] Una partida de "completar el mapa" pregunta cada elemento del nivel elegido exactamente una vez y muestra el contador "n/total".
- [x] En el nivel `ccaa` solo se preguntan comunidades; en `provincia`, solo provincias (y comunidades uniprovinciales); en `mixed`, ambos.
- [x] Ninguna partida tiene límite de tiempo.

**Juego "¿Dónde está X?"**

- [x] Pulsar la zona correcta la marca en verde y suma 10 puntos más el bonus de racha (máx. +10).
- [x] Pulsar una zona incorrecta la marca en rojo, resalta la correcta, resta 0 puntos y reinicia la racha.

**Juego "¿Cómo se llama esto?"**

- [x] Se resalta una zona y aparecen exactamente 4 opciones distintas, entre las que está la correcta una sola vez.
- [x] Las opciones son del mismo nivel que la pregunta.
- [x] Elegir la correcta o la incorrecta produce el mismo feedback y puntuación que en "¿Dónde está X?".

**Fallos y repaso**

- [x] Un elemento fallado reaparece después en la misma partida.
- [x] La pantalla final muestra puntos totales, mejor racha y número de aciertos.

**Persistencia y medallas**

- [x] Tras responder, `localStorage["educa:v1:progress"]` contiene `version: 1` y el `seen`/`correct` actualizado del elemento.
- [x] Al recargar la página, los puntos totales, la mejor racha y el progreso por elemento se conservan.
- [x] Si `localStorage` no está disponible, la app sigue funcionando y no lanza errores (el progreso no se conserva).
- [x] Una comunidad con algún elemento preguntado menos de 3 veces no muestra medalla.
- [x] Con todos sus elementos preguntados ≥ 3 veces, muestra bronce con ≥ 60 %, plata con ≥ 80 % y oro con ≥ 95 % de aciertos.
- [x] Ceuta y Melilla pueden obtener medalla con sus propios aciertos.

**Adaptación**

- [ ] Se puede jugar una partida completa con táctil en una pantalla de 768 px de ancho y con ratón en una de 1280 px, sin scroll horizontal.
- [x] Todos los textos visibles están en español de España.

---

## Decisiones

**Alcance y reparto**

- **Sí:** dividir el trabajo en tres specs (01 motor + mapa político, 02 relieve, 03 ríos). Con un solo tema validamos el motor y después solo se añaden datos.
- **No:** una única spec con los cuatro dominios. Mezcla demasiadas decisiones y es difícil de verificar.
- **Sí:** preparar el motor para elementos de tipo `zone`, `line` y `point`, pero implementar solo `zone`. Evita rehacer el modelo en las SPEC 02 y 03 sin adelantar su trabajo.

**Tecnología**

- **Sí:** HTML + CSS + JavaScript puro, sin framework ni compilación. Se abre con doble clic y se publica en cualquier hosting estático.
- **No:** React, Vue u otro framework. Es excesivo para una app pequeña con pocos estados.
- **Sí:** `<script>` clásicos y SVG incrustado en `index.html`. Los módulos ES y `fetch` fallan en `file://`.
- **No:** servidor local o paso de compilación. Añadiría fricción para quien no es desarrollador.
- **Sí:** SVG con licencia libre (Wikimedia Commons), adaptado y corregido después por la usuaria. Cada zona es un elemento clicable y escala sin perder calidad.
- **No:** imágenes estáticas o librerías de mapas (Leaflet). Más pesadas y menos controlables.

**Juego**

- **Sí:** dos tipos de juego ("¿Dónde está X?" y "¿Cómo se llama esto?"), tres niveles (comunidades, provincias, mezcla) y dos modos (rápido de 10 preguntas y completar el mapa).
- **No:** arrastrar nombres, puzle y contrarreloj. Son más trabajo y no son necesarios para validar la idea.
- **Sí:** sin límite de tiempo, por ser una niña de 9-10 años. Evita presión y errores por prisa.
- **Sí:** el fallo no resta puntos; se muestra la respuesta correcta y el elemento reaparece en la partida.
- **Sí:** un elemento por geometría; las comunidades uniprovinciales cuentan en ambos niveles. Evita preguntar dos veces lo mismo en el nivel mixto.
- **Sí:** selección aleatoria de preguntas. **No:** repaso espaciado por historial de fallos (otra spec si hace falta).

**Persistencia y medallas**

- **Sí:** `localStorage` con clave versionada `educa:v1:progress`. Cabe de sobra, no necesita consultas y permite migrar el formato después.
- **No:** IndexedDB, cuentas o servidor. Es excesivo para un único perfil.
- **Sí:** perfil único, sin nombre ni cuentas.
- **Sí:** medallas calculadas a partir del progreso, no guardadas. Cambiar los umbrales no obliga a migrar datos.
- **Sí:** umbrales de medalla propuestos (mínimo 3 intentos; 60 / 80 / 95 %) y puntos (+10 más bonus de racha con tope +10). Son valores de partida, revisables tras probar con la niña.

**Idioma y contenido**

- **Sí:** español de España, con nombres oficiales en todas las lenguas cooficiales cuando existan.
- **Sí:** el contenido se ajustará a Revuela mediante la revisión de la usuaria. No se ha podido consultar el índice del libro.

**Calidad**

- **Sí:** verificación manual con los criterios de aceptación y los "Prueba:" de cada paso.
- **No:** tests automatizados en esta spec. Con la lógica pensada para probarse desde consola (`game.js` sin DOM) se pueden añadir más adelante.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| No se encuentra un SVG libre con provincias, o sus ids y geometrías no son utilizables. | El paso 2 se resuelve antes de escribir datos. Si no hay un SVG válido, se descarta la fuente, se busca otra y, como último recurso, se simplifica y se dibuja a mano. Se anota la licencia en `assets/MAP-LICENSE.md`. |
| Provincias pequeñas o muy juntas (Madrid, Cantabria, País Vasco, Ceuta, Melilla) son difíciles de pulsar en táctil. | En el paso 13 se permite ampliar el mapa con zoom y desplazamiento, o ampliar el área de pulsación. Se prueba específicamente con estas zonas. |
| Los nombres cooficiales o su ortografía son erróneos o no coinciden con Revuela. | Los nombres están solo en `data/spain.js`, un único fichero fácil de corregir. La usuaria los revisa tras el paso 4. |
| `localStorage` desactivado (modo privado) o borrado por el navegador. | `storage.js` usa un objeto en memoria como respaldo. La app sigue funcionando, aunque no conserva el progreso. |
| Cambios futuros en el formato de progreso. | La clave incluye `:v1` y el objeto lleva `version: 1`, para poder migrar. |
| Los umbrales de medalla resultan demasiado fáciles o demasiado difíciles. | Los umbrales son constantes en `js/medals.js`, ajustables sin tocar los datos guardados. |
| Los 4 distractores del juego "¿Cómo se llama esto?" son demasiado fáciles o repiten pistas obvias. | Se prefieren distractores de la misma comunidad o limítrofes. El criterio se puede refinar sin cambiar el modelo de datos. |

---

## Lo que **no** entra en esta spec

- Relieve: cordilleras, sierras y montañas (SPEC 02).
- Ríos y vertientes (SPEC 03).
- Otros tipos de juego: arrastrar, puzle, contrarreloj.
- Varios perfiles, cuentas, nube o servidor.
- Modo offline o app instalable (PWA).
- Capitales, banderas y otros datos de las comunidades.
- Repaso espaciado según el historial de fallos.
- Tests automatizados.

Cada una de estas cosas, si llega, va en su propia spec.
