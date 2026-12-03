/** Una pregunta al modelo de IA del narrador: elegir una de las opciones (clave → descripción). */
export interface PreguntaElegirDto {
  /** Lo de la partida que sirve para decidir. */
  contexto: unknown;
  instrucciones: string;
  opciones: Record<string, string>;
}
