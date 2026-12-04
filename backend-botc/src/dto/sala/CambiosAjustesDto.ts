/** Los ajustes de la partida que cambia el narrador (Preferencias > Partida); lo que no viene, no se cambia. El fondo va aparte. */
export interface CambiosAjustesDto {
  grimorioJugadores?: boolean;
  segundosPorFicha?: number;
  mensajes?: 'ninguno' | 'vecinos' | 'todos';
  ocultarCamarasConversacion?: boolean;
}
