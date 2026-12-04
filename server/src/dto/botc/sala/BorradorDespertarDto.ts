/**
 * Lo que se quiere mandar a un despertar, tal cual se pide: una ficha o una
 * tarjeta, y lo que lleve (asientos, personajes, texto, alineamiento). Lo que no
 * lleva puede faltar o ser null (un EnvioDespertar ya compuesto también vale).
 */
export interface BorradorDespertarDto {
  ficha?: string | null;
  tarjeta?: string | null;
  jugadores?: readonly string[];
  personajes?: readonly string[];
  texto?: string | null;
  alineamiento?: string | null;
}
