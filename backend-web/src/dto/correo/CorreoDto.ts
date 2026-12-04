/** Un correo listo para enviar. */
export interface CorreoDto {
  /** A quién: si son varios, a cada uno le llega el suyo (nadie ve las direcciones de los demás). */
  para: string[];
  asunto: string;
  html: string;
  /** La versión en texto plano (y la que se escribe en la consola si no hay con qué enviar). */
  texto: string;
}
