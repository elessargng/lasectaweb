/**
 * Configuración de la historia de la partida. Se lee del entorno aquí, una vez, y
 * se inyecta.
 */
export interface ConfigHistoria {
  /**
   * El guardarraíl del diario: qué pasa si algo cambia la partida sin apuntarlo.
   * En producción se deja estar, en los tests falla y en desarrollo se avisa.
   */
  cambioSinHecho: 'falla' | 'avisa' | 'calla';
}

export function leerConfigHistoria(env: NodeJS.ProcessEnv = process.env): ConfigHistoria {
  if (env.NODE_ENV === 'production') return { cambioSinHecho: 'calla' };
  return { cambioSinHecho: env.NODE_ENV === 'test' ? 'falla' : 'avisa' };
}
