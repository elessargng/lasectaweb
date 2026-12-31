import type { FinPropuesto, Partida } from '../../partida/Partida';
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
    return partida.grimorio.marca.hayMarca() ? null : 'Nadie lleva la calavera.';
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
    if (nominaciones.votacion.empezada()) return 'Esta nominación ya se ha votado.';
    if (nominaciones.votacion.enMarcha()) return 'La cuenta atrás ya está en marcha.';
    return yo.rol === 'narrador' && nominaciones.nominacion()?.cuentaAtrasFin === null ? null : SIN_NOMINACION;
  },
  'dia:reiniciarVotacion': ({ partida }, yo) =>
    yo.rol === 'narrador' && partida.nominaciones.votacion.enMarcha() ? null : 'No hay ninguna votación en marcha.',
  // De noche no se marca a nadie: la calavera es de las ejecuciones del día
  'dia:marcar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede marcar una ficha.';
    if (partida.fases.actual().momento === 'noche') return 'De noche no se marca a nadie.';
    return partida.plaza().length > 0 ? null : 'La plaza no tiene asientos.';
  },
  'dia:desmarcar': conCalavera('Solo un narrador puede desmarcar.'),
  'dia:ejecutar': conCalavera('Solo un narrador puede ejecutar.'),
};

/** Lo que contesta un caso de uso: el error, nada (null) o un valor. */
type Contesta = string | null | { valor: string };

/**
 * Nominar, como caso de uso (ver Juicio.nominar). Contesta (valor) «comoAldeano» si
 * hace falta saberlo y no viene (no se nomina: hay que volver a pedirlo con la
 * respuesta); con la Virgen, «ejecutado» o, si la partida parece acabada, su final (ver valorFinal).
 */
export function nominarEnLaPartida(partida: Partida, [desde, hasta]: [string, string], comoAldeano?: boolean): Contesta {
  const r = partida.juicio.nominar(desde, hasta, comoAldeano === undefined ? {} : { comoAldeano });
  if (!r) return null;
  if ('error' in r) return r.error;
  if ('pregunta' in r) return { valor: r.pregunta };
  return { valor: r.final ? valorFinal(r.final) : 'ejecutado' };
}

/** Ejecutar a quien lleva la calavera, como caso de uso: si la partida parece acabada, contesta su final (ver valorFinal). */
export function ejecutarEnLaPartida(partida: Partida, jugadorId: string): Contesta {
  const r = partida.ejecuciones.conCalavera(jugadorId);
  if ('error' in r) return r.error;
  return r.final ? { valor: valorFinal(r.final) } : null;
}
