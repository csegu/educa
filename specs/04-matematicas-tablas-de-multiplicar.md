# SPEC 04 — Área de Matemáticas: tablas de multiplicar y menú de áreas

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-03
> **Objetivo:** Una pantalla inicial con dos áreas, "Sociales" (todo lo actual) y "Matemáticas", donde una niña de 4.º de primaria practica las tablas de multiplicar del 1 al 12 escribiendo el resultado, con su progreso y una medalla por tabla.

---

## Alcance

**Dentro:**

- Una pantalla inicial nueva con dos áreas: "Sociales" y "Matemáticas", bajo el nombre **ConsoEduca** (título de la pantalla y de la pestaña; juego de palabras con el colegio).
- "Sociales" lleva a la pantalla de temas actual (Comunidades y provincias, Relieve y Ríos). No cambia ningún juego de Sociales ni su progreso.
- "Matemáticas" lleva a un menú propio con un único tema: "Tablas de multiplicar".
- Preguntas de la forma `a × b = ?`, con `a` y `b` entre 1 y 12 (144 operaciones). `7 × 8` y `8 × 7` son preguntas distintas.
- La niña escribe el resultado con un teclado numérico en pantalla (también acepta el teclado físico). No hay opciones para elegir.
- En el menú, elegir las tablas a practicar: una, varias o todas (1 a 12). La tabla es el primer factor `a`.
- Dos modos de partida:
  - Partida rápida: 10 preguntas al azar de las tablas elegidas, sin repetir operación, y una ronda de repaso con las falladas.
  - Completar la tabla: las 12 operaciones de cada tabla elegida, una vez cada una, y repaso de las falladas.
- Sin límite de tiempo. Un fallo no resta puntos.
- Feedback de acierto y fallo. En un fallo se muestra la operación con su resultado correcto.
- Progreso por operación (`seen`, `correct`) guardado en `localStorage`, junto al de Sociales.
- Una medalla por tabla (12), con las reglas de siempre: mínimo 3 intentos por operación, bronce ≥ 60 %, plata ≥ 80 %, oro ≥ 95 %.
- Puntos y racha compartidos con Sociales.
- Motor propio sin DOM ni `localStorage`, en `js/math.js`, que se puede probar con Node.
- "Mi progreso" sigue siendo una única pantalla, ahora con una sección por área.

**Fuera de alcance (para specs futuras):**

- Otras operaciones: sumas, restas, divisiones y problemas con enunciado.
- Preguntas con hueco (`7 × ? = 56`) y otras formas de preguntar.
- Tabla del 0 y tablas por encima del 12.
- Elegir entre opciones (tipo test) como modo alternativo.
- Límite de tiempo, cronómetro y modo "contrarreloj".
- Una medalla global de Matemáticas.
- Guardar la selección de tablas entre sesiones.
- Una pantalla de "tablas más falladas" o un repaso inteligente basado en el historial.
- Varios perfiles, modo offline o PWA, y tests automatizados de interfaz.

**Qué cuenta como "tabla":** la tabla `n` son las 12 operaciones `n × 1` … `n × 12` (el primer factor es `n`). `7 × 8` cuenta para la tabla del 7 y `8 × 7`, para la del 8. Una operación pertenece a una sola tabla.

---

## Modelo de datos

### Datos fijos: `data/math.js`

Fichero nuevo. No hay lista escrita a mano: las 144 operaciones se generan con dos bucles, y sus ids son estables.

```js
const MUL_MIN = 1, MUL_MAX = 12;

// Operación: a × b. La tabla es `a`.
//   { id: "mul-7x8", a: 7, b: 8, answer: 56 }
const MULTIPLICATIONS = [ /* 144 entradas, de mul-1x1 a mul-12x12 */ ];

function mulId(a, b) { return "mul-" + a + "x" + b; }
```

### Áreas

Un registro nuevo en `js/themes.js` enlaza cada área con sus temas. `THEMES` y su contenido no cambian.

```js
const AREAS = {
  sociales:    { label: "Sociales",    themes: ["politico", "relieve", "rios"] },
  matematicas: { label: "Matemáticas", themes: ["tablas"] }
};
```

"Tablas de multiplicar" no entra en `THEMES`, porque no tiene lista de elementos ni mapa. Se gestiona con su propio menú y su propio motor.

### Estado de la partida (en memoria, `js/math.js`)

Objeto aparte del `game` de Sociales. Reutiliza las constantes de puntos y de racha de `game.js` (`POINTS_HIT`, `streakBonus`) para que las dos áreas puntúen igual.

```js
const mathGame = {
  mode: "quick",            // "quick" | "complete"
  tables: [7, 8],           // tablas elegidas (primer factor), 1 a 12
  queue: ["mul-7x8", /* ... */],
  currentId: "mul-7x8",
  retry: [],                // ids falladas, para la ronda de repaso
  score: 0, streak: 0, bestStreak: 0
};
```

Reglas del motor:

- `quick`: 10 operaciones al azar de las tablas elegidas, sin repetir. Si hay menos de 10 disponibles, se usan todas.
- `complete`: las 12 operaciones de cada tabla elegida, una vez cada una, en orden aleatorio.
- La respuesta es un entero. Se acepta si coincide exactamente con `answer`. Una respuesta vacía no se envía.
- La API del motor sigue la forma de `Game`: crear partida, `answer(...)` devuelve `{ correct, points, correctAnswer, streak }`, y no toca el DOM ni `localStorage`.

### Progreso guardado

No cambia el formato. Se mantienen la clave `educa:v1:progress` y `version: 1`. Cada operación se guarda en `elements` con su id, igual que los demás elementos:

```js
elements: { "mul-7x8": { seen: 4, correct: 3, lastSeen: "2026-12-03" } }
```

Los ids `mul-` no colisionan con `ccaa-`, `prov-`, `sist-`, `sub-`, `dep-` ni `pico-`. No hace falta migrar, porque solo se añaden claves. `stats` (puntos, mejor racha y partidas) es compartido con Sociales.

La selección de tablas del menú no se guarda: se reinicia, sin ninguna marcada, cada vez que se abre la app.

### Medallas

No se guardan: se calculan. `medalFromMembers` de `js/medals.js` ya acepta una lista de objetos con `id`, así que se reutiliza sin cambios:

```js
// Medalla de la tabla n: sus 12 operaciones n × 1 … n × 12
function computeTableMedal(n, progress)   // mismo formato que computeMedal
function allTableMedals(progress)         // las 12, de la tabla del 1 a la del 12
```

Mínimo 3 intentos por operación (`MEDAL_MIN_SEEN`) y umbrales 60 / 80 / 95 % (`MEDAL_THRESHOLDS`), igual que en el resto. Una tabla necesita, por tanto, al menos 36 respuestas para tener medalla.

### Convenciones

- Id de operación: `mul-AxB`, sin ceros a la izquierda (`mul-7x8`, `mul-12x3`).
- Los textos visibles usan "×" (U+00D7) y no "x" ni "*".
- Cada operación pertenece a la tabla de su primer factor `a`.

---

## Plan de implementación

Ficheros nuevos o modificados:

```text
data/math.js           # NUEVO: MULTIPLICATIONS (144), mulId
js/math.js             # NUEVO: motor de las tablas (sin DOM ni localStorage)
js/math-ui.js          # NUEVO: menú, partida con teclado numérico y progreso de Matemáticas
js/themes.js           # + AREAS
js/medals.js           # + computeTableMedal, allTableMedals
js/ui.js, js/main.js   # pantalla de áreas como inicio, vuelta atrás y progreso por área
index.html             # + screen-areas, screen-menu-math, screen-play-math y orden de scripts
css/styles.css         # estilos de las áreas, las casillas de tablas y el teclado numérico
tools/smoke-test.js    # se amplía con datos, motor y medallas de las tablas
README.md, CLAUDE.md   # documentación
```

Orden de carga: `data/spain.js`, `data/relief.js`, `data/math.js`, `js/themes.js`, `storage`, `medals`, `map`, `game`, `math`, `ui`, `math-ui`, `main`. Siguen siendo `<script>` clásicos.

1. **Datos.** Crear `data/math.js` con `MULTIPLICATIONS` (144 entradas) y `mulId`, y enlazarlo en `index.html`. Prueba: la app se comporta igual, `node tools/smoke-test.js` sigue sin `FAIL`, y en consola `MULTIPLICATIONS.length === 144`, con ids únicos y `answer === a * b` en todas.
2. **Motor de las tablas.** Crear `js/math.js` con crear partida (`quick` y `complete`), `answer`, repaso y fin. Reutiliza `POINTS_HIT` y `streakBonus`; si no son accesibles desde fuera de `game.js`, se exponen en `Game` sin cambiar su comportamiento. Prueba: ampliar `smoke-test.js` con partidas de ambos modos: 10 preguntas sin repetir en `quick` (y 12 si solo hay una tabla marcada, se hacen 10 de ellas), 12 por tabla en `complete`, puntos y racha iguales que en Sociales, y repaso de las falladas.
3. **Medallas por tabla.** En `medals.js`, `computeTableMedal` y `allTableMedals`, apoyadas en `medalFromMembers`. Prueba: `smoke-test.js` con progreso simulado: sin medalla, bronce, plata y oro, y una operación con menos de 3 intentos que impide la medalla de su tabla pero no la de otra.
4. **Pantalla de áreas.** Añadir `screen-areas` ("Sociales" y "Matemáticas") como pantalla inicial. "Sociales" abre `screen-themes`, que gana un botón "‹ Cambiar de área". "Matemáticas" abre `screen-menu-math` (vacía por ahora, solo con el botón de volver). Añadir `AREAS` en `themes.js`. Prueba: la app abre en las áreas, y los juegos de los 3 temas de Sociales (¿Dónde está? y ¿Cómo se llama? en cada uno, y la vertiente en Ríos) siguen arrancando y terminando igual.
5. **Menú de Tablas.** En `screen-menu-math`, 12 casillas de tabla, todas desmarcadas al abrir, un botón "Todas" que las marca todas y la elección de modo (partida rápida o completar la tabla). El botón de jugar está desactivado mientras no haya ninguna tabla marcada. La selección no se guarda. Prueba: las combinaciones de tablas y modos arrancan el motor con la configuración correcta en consola, y al abrir el menú no hay ninguna casilla marcada.
6. **Partida con teclado numérico.** Crear `screen-play-math` con la operación (`7 × 8 = ?`), la respuesta escrita, teclado de 0-9 con "Borrar" y "Comprobar", y soporte del teclado físico (dígitos, Retroceso y Enter). Prueba: jugar una partida rápida entera con ratón y con teclado físico, con acierto y fallo, y comprobar que la respuesta vacía no se envía.
7. **Feedback, repaso y fin de partida.** Mostrar acierto y fallo (con el resultado correcto en un fallo), hacer la ronda de repaso y mostrar el resultado final en `screen-end`, con puntos y racha. Registrar cada respuesta con `recordAnswer` y la partida con `recordGameEnd`. Prueba: tras jugar, `localStorage["educa:v1:progress"]` conserva `version: 1` y contiene `mul-AxB` con `seen` y `correct`, y `stats` suma los puntos.
8. **Progreso de Matemáticas.** En `screen-progress`, una sección "Matemáticas" con las 12 tablas, su medalla y el porcentaje, junto a las de Sociales. Prueba: con progreso simulado se ven "sin medalla", bronce, plata y oro, y el progreso de ambas áreas se conserva tras recargar.
9. **Adaptación táctil.** Ajustar `styles.css` para que las teclas y las casillas tengan al menos 44 px de área de pulsación y que todo se vea bien en 768 y 1280 px. Prueba: jugar una partida completa en el emulador táctil, sin scroll horizontal.
10. **Documentación.** Actualizar `README.md` y `CLAUDE.md` con las áreas, `data/math.js`, `js/math.js`, `js/math-ui.js` y el nuevo orden de carga. Prueba: `node tools/smoke-test.js` termina sin `FAIL` y la consola sigue diciendo "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…".

---

## Criterios de aceptación

**Arranque y navegación**

- [x] Al abrir `index.html` con doble clic (`file://`) la app carga sin errores en la consola y muestra la pantalla de áreas con "Sociales" y "Matemáticas".
- [x] La consola sigue mostrando "Datos correctos: 62 elementos…" y "Datos del relieve correctos: 22 elementos…".
- [x] "Sociales" abre la pantalla de temas con "Comunidades y provincias", "Relieve" y "Ríos", y desde ella se puede volver a las áreas.
- [x] Los juegos de los 3 temas de Sociales (¿Dónde está? y ¿Cómo se llama? en cada uno, y la vertiente en Ríos) arrancan, se juegan y terminan igual que antes.
- [x] `node tools/smoke-test.js` termina sin ningún `FAIL`.
- [x] "Matemáticas" abre el menú de Tablas de multiplicar, y desde él se puede volver a las áreas.

**Datos**

- [x] `MULTIPLICATIONS` tiene 144 entradas con ids únicos `mul-AxB`, con `a` y `b` entre 1 y 12 y `answer === a * b`.
- [x] `7 × 8` y `8 × 7` son dos operaciones distintas, cada una en la tabla de su primer factor.

**Menú de Tablas**

- [x] Ninguna tabla aparece marcada al abrir el menú, y sigue así tras recargar la página.
- [x] Se puede marcar y desmarcar cada tabla, y el botón "Todas" las marca todas.
- [x] Con ninguna tabla marcada, el botón de jugar está desactivado.
- [x] Se puede elegir entre partida rápida y completar la tabla.

**Partidas**

- [x] La partida rápida hace 10 preguntas distintas de las tablas marcadas. Con una sola tabla marcada, hace 10 de sus 12 operaciones.
- [x] "Completar la tabla" pregunta las 12 operaciones de cada tabla marcada, una vez cada una, y muestra el contador "n/total".
- [x] Si hay fallos, tras las preguntas hay una ronda de repaso con las operaciones falladas.
- [x] La respuesta se escribe con el teclado numérico en pantalla (0-9, "Borrar" y "Comprobar") y también con el teclado físico (dígitos, Retroceso y Enter).
- [x] Una respuesta vacía no se envía.
- [x] Un acierto da los mismos puntos y racha que en Sociales. Un fallo muestra la operación con su resultado correcto y no resta puntos.
- [x] Ninguna partida tiene límite de tiempo.

**Progreso y medallas**

- [x] Tras responder, `localStorage["educa:v1:progress"]` conserva `version: 1` y contiene el `seen` y `correct` de la operación con su id (`mul-AxB`).
- [x] Los puntos y la mejor racha de Matemáticas se suman a los de Sociales en `stats`.
- [x] Al recargar, el progreso de Matemáticas y el de Sociales se conservan.
- [x] La medalla de una tabla no se concede si alguna de sus 12 operaciones tiene menos de 3 intentos.
- [x] Con todas sus operaciones con 3 o más intentos, la medalla de la tabla es bronce con ≥ 60 %, plata con ≥ 80 % y oro con ≥ 95 %.
- [x] La falta de intentos en una tabla no afecta a la medalla de otra.
- [x] La pantalla de progreso muestra una sección de Matemáticas con las 12 tablas, su medalla y su porcentaje, junto a las de Sociales.
- [x] Si `localStorage` no está disponible, la app sigue funcionando sin errores.

**Adaptación e idioma**

- [x] Se puede jugar una partida completa de Matemáticas con táctil a 768 px y con ratón a 1280 px, sin scroll horizontal.
- [x] Las teclas y las casillas de tabla tienen un área de pulsación de al menos 44 px.
- [x] Todos los textos visibles están en español de España, y las operaciones usan "×".

---

## Decisiones

**Alcance y reparto**

- **Sí:** una pantalla de áreas con "Sociales" y "Matemáticas", y todo lo actual dentro de Sociales. Deja sitio para más áreas sin saturar el menú de temas.
- **Sí:** esta spec incluye el menú de áreas y las tablas a la vez. Sin la segunda área, el menú de áreas no tendría sentido.
- **No:** otras operaciones (sumas, restas, divisiones) ni problemas con enunciado. Entrarían en otra spec.
- **No:** preguntas con hueco (`7 × ? = 56`). Por indicación de la usuaria, solo se pregunta el resultado.
- **Sí:** tablas del 1 al 12, y `a × b` y `b × a` como preguntas distintas, por indicación de la usuaria.
- **No:** la tabla del 0 ni valores por encima de 12.

**Modelo de datos**

- **Sí:** las 144 operaciones se generan con dos bucles en `data/math.js`, sin lista escrita a mano. Una lista de 144 líneas no aporta nada y sería fácil de equivocar.
- **No:** meter las operaciones en `THEMES`. No tienen lista de elementos de mapa ni SVG, y forzarlas obligaría a tocar el motor de Sociales.
- **Sí:** un motor propio, `js/math.js`, sin DOM ni `localStorage`, que reutiliza las constantes de puntos y racha de `game.js`. `game.js` está pensado para elementos de mapa y adaptarlo lo ensuciaría.
- **Sí:** una operación pertenece a la tabla de su primer factor. Así cada operación cuenta en una sola medalla.
- **Sí:** misma clave `educa:v1:progress` y `version: 1`, con ids `mul-AxB` en `elements`. Sin colisión y sin migración.
- **Sí:** progreso por operación (144 entradas), para poder afinar el repaso más adelante.

**Juego**

- **Sí:** la respuesta se escribe con teclado numérico en pantalla y también con el físico. Escribir entrena mejor el cálculo mental que elegir entre opciones, y no se acierta por descarte.
- **No:** modo tipo test. Podría añadirse como alternativa en otra spec.
- **Sí:** dos modos, partida rápida (10 preguntas) y completar la tabla, con ronda de repaso de las falladas, igual que en Sociales.
- **Sí:** se pueden marcar varias tablas a la vez, con un botón "Todas".
- **Sí:** la selección de tablas no se guarda y ninguna aparece marcada al abrir el menú. Guardarla añadiría un campo nuevo al progreso, y marcarlas todas por defecto obligaría a desmarcar a mano para practicar solo una tabla.
- **Sí:** sin límite de tiempo y un fallo no resta puntos, como en Sociales.
- **No:** cronómetro ni modo contrarreloj.

**Progreso y medallas**

- **Sí:** una medalla por tabla (12), con los umbrales y el mínimo de 3 intentos de siempre. Reutiliza `medalFromMembers` sin cambiarla.
- **No:** una medalla global de Matemáticas. Se puede añadir más adelante sin migrar nada, porque las medallas se calculan.
- **Sí:** puntos y racha compartidos con Sociales, para mantener `stats` sin cambios.
- **Sí:** "Mi progreso" sigue siendo una única pantalla, con una sección por área.

**Calidad**

- **Sí:** verificación con `node tools/smoke-test.js` ampliado, los "Prueba:" de cada paso y los criterios de aceptación.
- **No:** tests automatizados de interfaz.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La medalla de una tabla exige 36 respuestas como mínimo (12 operaciones × 3 intentos), y la niña puede tardar mucho en conseguirla. | Es la regla de siempre y los umbrales son constantes en `js/medals.js`. Si resulta excesiva, se ajusta `MEDAL_MIN_SEEN` o se define un mínimo propio para las tablas sin tocar los datos guardados. |
| Con la partida rápida y muchas tablas marcadas, algunas operaciones salen muy poco y la medalla de su tabla tarda en completarse. | "Completar la tabla" garantiza una pasada por todas las operaciones de las tablas marcadas. La pantalla de progreso muestra el porcentaje por tabla. |
| Cambiar la pantalla inicial rompe algo de Sociales: botones de volver, "Mi progreso" o el flujo entre pantallas. | El paso 4 va solo y comprueba los juegos de Sociales antes de añadir nada de Matemáticas. |
| El teclado numérico no se ve bien o las teclas son pequeñas en tablet. | Teclas de al menos 44 px, comprobado en el paso 9 en 768 y 1280 px. |
| El teclado físico y el de pantalla se pisan: un Enter envía dos veces la respuesta, o un dígito se escribe dos veces. | Un único manejador de entrada que actualiza la respuesta y la envía una sola vez, comprobado en el paso 6 con ratón y con teclado. |
| El teclado virtual del dispositivo táctil aparece y tapa la pantalla. | La respuesta se muestra en un elemento de texto, no en un campo `input`, así que no se abre el teclado del sistema. |
| Un fallo del motor de Matemáticas afecta a `game.js`. | Son módulos separados: `math.js` solo reutiliza las constantes de puntos y de racha, y no modifica nada de `game.js`. |
| `localStorage` desactivado o borrado. | Igual que en las SPEC 01 y 02: respaldo en memoria. La app sigue funcionando sin conservar el progreso. |

---

## Lo que **no** entra en esta spec

- Otras operaciones: sumas, restas, divisiones y problemas con enunciado.
- Preguntas con hueco (`7 × ? = 56`) y otras formas de preguntar.
- Tabla del 0 y tablas por encima del 12.
- Modo tipo test (elegir entre opciones) como alternativa al teclado.
- Cronómetro, límite de tiempo y modo contrarreloj.
- Una medalla global de Matemáticas.
- Guardar la selección de tablas entre sesiones.
- Repaso inteligente o pantalla de "tablas más falladas".
- Varios perfiles, modo offline o PWA, y tests automatizados de interfaz.

Cada una de estas cosas, si llega, va en su propia spec.
