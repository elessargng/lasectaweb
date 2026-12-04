/** Un cambio en los asientos (ver Sala.cambiarAsientos): añadir, quitar o mezclar, o mover de `desde` a `hasta`. */
export interface CambioAsientosDto {
  cambio: 'añadir' | 'quitar' | 'mezclar' | 'mover';
  desde?: string;
  hasta?: string;
}
