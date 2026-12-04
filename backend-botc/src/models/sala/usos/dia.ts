import type { FinPropuesto } from '../../partida/Partida';
import type { Permiso } from './permiso';

/** Lo que se puede hacer de día (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_DIA = [
  'dia:darPalabra',
  'dia:nominar',
  'dia:cerrarNominacion',
  'dia:votosNecesarios',
  'dia:cuentaAtras',
  'dia:reiniciarVotacion',
  'dia:marcar',
  'dia:desmarcar',
  'dia:ejecutar',
] as const;
export type UsoDia = (typeof USOS_DIA)[number];

export const SIN_NOMINACION = 'No hay ninguna nominación abierta.';

/** Lo que se contesta si la partida parece acabada tras ejecutar: «final» (quedan dos vivos), «ganaBueno» o «ganaMalvado». */
export const valorFinal = (fin: FinPropuesto) => (fin === 'dosVivos' ? 'final' : fin === 'bueno' ? 'ganaBueno' : 'ganaMalvado');

/** Un narrador, con una nominación abierta. */
export const conNominacion: Permiso = ({ partida }, yo) => (yo.rol === 'narrador' && partida.nominaciones.nominacion() ? null : SIN_NOMINACION);

/** Un narrador, con alguien que lleva la calavera (si no, `noPuede`). */
export const conCalavera =
  (noPuede: string): Permiso =>
  ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return noPuede;
    return partida.grimorio.hayMarca() ? null : 'Nadie lleva la calavera.';
  };

/** Quién puede hacer cada cosa de día y, si no, por qué. */
export const PERMISOS: Record<UsoDia, Permiso> = {
  'dia:darPalabra': (_juego, yo) => (yo.rol === 'narrador' ? null : 'Solo un narrador da la palabra.'),
  // Solo de día
  'dia:nominar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede abrir una nominación.';
    if (partida.fases.actual().momento !== 'dia') return 'Solo se nomina de día.';
    return partida.plaza().length >= 2 ? null : 'Hacen falta al menos dos asientos.';
  },
  'dia:cerrarNominacion': conNominacion,
  'dia:votosNecesarios': conNominacion,
  // Una vez arrancada no se puede volver a pulsar (para eso está reiniciarVotacion)
  'dia:cuentaAtras': ({ partida }, yo) => {
    const { nominaciones } = partida;
    if (nominaciones.hayVotacion()) return 'Esta nominación ya se ha votado.';
    if (nominaciones.votacionEnMarcha()) return 'La cuenta atrás ya está en marcha.';
    return yo.rol === 'narrador' && nominaciones.nominacion()?.cuentaAtrasFin === null ? null : SIN_NOMINACION;
  },
  'dia:reiniciarVotacion': ({ partida }, yo) =>
    yo.rol === 'narrador' && partida.nominaciones.votacionEnMarcha() ? null : 'No hay ninguna votación en marcha.',
  // De noche no se marca a nadie: la calavera es de las ejecuciones del día
  'dia:marcar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede marcar una ficha.';
    if (partida.fases.actual().momento === 'noche') return 'De noche no se marca a nadie.';
    return partida.plaza().length > 0 ? null : 'La plaza no tiene asientos.';
  },
  'dia:desmarcar': conCalavera('Solo un narrador puede desmarcar.'),
  'dia:ejecutar': conCalavera('Solo un narrador puede ejecutar.'),
};
