/**
 * Una consulta a la base de datos: el SQL, con «?» donde van los valores, y los
 * valores aparte (nunca dentro del SQL). La escriben las clases XConsultas de los
 * repositorios.
 */
export interface Consulta {
  sql: string;
  parametros: readonly unknown[];
}

/** Las marcas de n valores («?, ?, ?»), para un IN o un VALUES. */
export const marcas = (n: number): string => Array.from({ length: n }, () => '?').join(', ');
