/* Datos de las tablas de multiplicar (SPEC 04).
 *
 * No hay lista escrita a mano: las 144 operaciones se generan con dos bucles.
 * Cada operación pertenece a la tabla de su primer factor `a`.
 *   { id: "mul-7x8", a: 7, b: 8, answer: 56 }
 */

const MUL_MIN = 1, MUL_MAX = 12;

function mulId(a, b) { return "mul-" + a + "x" + b; }

const MULTIPLICATIONS = [];
for (let a = MUL_MIN; a <= MUL_MAX; a++) {
  for (let b = MUL_MIN; b <= MUL_MAX; b++) {
    MULTIPLICATIONS.push({ id: mulId(a, b), a: a, b: b, answer: a * b });
  }
}
