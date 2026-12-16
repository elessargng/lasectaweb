/**
 * Configuración de las salas de juego. Se lee del entorno aquí, una vez, y se
 * inyecta.
 */
export interface ConfigSalas {
  /** Cuántas salas puede haber abiertas a la vez (el servidor de vídeo no da para más). */
  maximo: number;
  /** Cuánto aguanta una sala sin nadie conectado antes de cerrarse sola (ms). */
  vaciaMs: number;
  /** Cada cuánto se miran las salas vacías (expresión cron). */
  cronLimpieza: string;
}

const HORA_MS = 60 * 60 * 1000;

export function leerConfigSalas(env: NodeJS.ProcessEnv = process.env): ConfigSalas {
  const maximo = Number.parseInt(env.BOTC_MAX_SALAS || '', 10);
  const horas = Number.parseFloat(env.BOTC_SALA_VACIA_HORAS || '');
  return {
    maximo: maximo > 0 ? maximo : 4,
    vaciaMs: (horas > 0 ? horas : 2) * HORA_MS,
    cronLimpieza: '*/10 * * * *',
  };
}
