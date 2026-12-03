/** Cómo fue la última vez que se sincronizó algo con una fuente externa. */
export interface EstadoSincronizacionDto {
  /** Qué se sincroniza («personajes», «traducciones»). */
  id: string;
  ultimoIntento: string;
  /** La última vez que salió bien; null si nunca. */
  ultimoExito: string | null;
  /** Por qué falló el último intento; null si salió bien. */
  error: string | null;
}
