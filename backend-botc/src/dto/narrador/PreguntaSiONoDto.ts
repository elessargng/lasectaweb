/** Una pregunta de sí o no al modelo de IA del narrador, con lo que significa cada respuesta. */
export interface PreguntaSiONoDto {
  /** Lo de la partida que sirve para decidir. */
  contexto: unknown;
  instrucciones: string;
  si: string;
  no: string;
}
