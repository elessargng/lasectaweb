/** Las sincronizaciones del catálogo que se vigilan, con el nombre que se enseña. */
export const SINCRONIZACIONES = {
  personajes: 'Personajes',
  traducciones: 'Traducciones de los personajes',
  djinn: 'Reglas del Djinn',
} as const;
export type IdSincronizacion = keyof typeof SINCRONIZACIONES;

/**
 * La copia local sigue valiendo si se sincronizó hace `vigenciaMs` o menos. Si
 * nunca se ha sincronizado (no hay nada), no vale.
 */
export function copiaVigente(ultima: Date | null, vigenciaMs: number, ahora = Date.now()): boolean {
  return !!ultima && ahora - ultima.getTime() <= vigenciaMs;
}
