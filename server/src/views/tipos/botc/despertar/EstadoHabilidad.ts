/**
 * Cómo está el despertar guiado de una fila del orden de noche:
 * - listo: se hace solo, con un clic;
 * - falta: falta algo en el grimorio (ver los avisos) y no se puede;
 * - revisar: el narrador mira lo propuesto (las opciones) y lo cambia si quiere antes de mandarlo;
 * - esperando: se le ha pedido que elija y aún no ha contestado;
 * - hecho: ya está, esta noche.
 */
export type EstadoHabilidad = 'listo' | 'falta' | 'revisar' | 'esperando' | 'hecho';
