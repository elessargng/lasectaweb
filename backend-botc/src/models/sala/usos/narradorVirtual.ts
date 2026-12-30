import { noPuedeNominar, nominoHoy } from '../../narradorVirtual/dia/reglasDia';
import type { Participante } from '../Participantes';
import type { SalaDeJuego } from '../../SalaDeJuego';
import type { Permiso } from './permiso';
import type { AccionJugador } from '../../narradorVirtual/etapas/Etapa';
import { DECLARACIONES_DIA } from '../../personajes';
import { noPuedeDeclarar } from '../../personajes/DeclaracionDia';
import { Violinista } from '../../narradorVirtual/etapas/Violinista';

/** Lo que se puede pedir al narrador virtual (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_NARRADOR_VIRTUAL = [
  'narradorVirtual:anadir',
  'narradorVirtual:quitar',
  'narradorVirtual:nominar',
  'narradorVirtual:defensa',
  'narradorVirtual:voto',
  'narradorVirtual:listo',
  'narradorVirtual:seguirNominando',
  'narradorVirtual:terminarReloj',
] as const;
export type UsoNarradorVirtual = (typeof USOS_NARRADOR_VIRTUAL)[number];

/** El uso de cada declaración del día (ver models/personajes): `declarar:<id>`. */
export const usoDeDeclarar = (id: string) => `declarar:${id}`;

/** El turno de la nominación del narrador virtual en el que está el de ese jugador (quien nomina o el nominado). */
export const enSuTurno = (juego: SalaDeJuego, yo: Participante, turno: 'acusacion' | 'defensa') => {
  const { partida, narrador } = juego;
  const n = partida.nominaciones.nominacion();
  const mio = partida.jugadorDe(yo.id)?.id;
  return narrador.actual()?.turno === turno && !!n && !!mio && (turno === 'acusacion' ? n.desde : n.hasta) === mio;
};

/** Quién puede pedir cada cosa al narrador virtual y, si no, por qué (también cada declaración del día). */
/** Se está en las nominaciones del narrador virtual y no hay ninguna abierta. */
const nominandoSinNominacion = ({ partida, narrador }: SalaDeJuego) => narrador.actual()?.etapa === 'nominaciones' && !partida.nominaciones.nominacion();

export const PERMISOS: Record<string, Permiso> = {
  // En lugar de hacerse narrador; solo con cuenta: los invitados, no
  'narradorVirtual:anadir': ({ sala }, yo) => {
    if (sala.participantes.papeles.hayNarrador() || yo.rol === 'narrador') return 'La sala ya tiene narrador.';
    return yo.persona.tipo === 'usuario' ? null : 'Para añadir un narrador virtual necesitas una cuenta.';
  },
  // Solo quien lo añadió, con el reloj de los privados o de la puesta en común en marcha
  'narradorVirtual:terminarReloj': ({ narrador, partida }, yo) => {
    const actual = narrador.actual();
    if (!actual || actual.creador !== yo.id) return 'Solo quien añadió al narrador virtual puede terminar su reloj.';
    const conReloj = (actual.etapa === 'privados' || actual.etapa === 'puestaEnComun') && partida.reloj.relojEnMarcha();
    return conReloj ? null : 'Ahora no hay ningún reloj que terminar.';
  },
  // Solo quien lo añadió
  'narradorVirtual:quitar': ({ narrador }, yo) => {
    if (!narrador.actual()) return 'La sala no tiene narrador virtual.';
    return narrador.actual()?.creador === yo.id ? null : 'Solo quien añadió al narrador virtual puede quitarlo.';
  },
  // De día, un jugador vivo nomina a otro (una vez al día, y a cada uno se le nomina una vez)
  'narradorVirtual:nominar': (juego, yo) => noPuedeNominar(juego, yo),
  // Quien nomina termina su acusación: le toca hablar al nominado
  'narradorVirtual:defensa': (juego, yo) => (enSuTurno(juego, yo, 'acusacion') ? null : 'Ahora no te toca acusar.'),
  // El nominado termina su defensa: empieza la votación
  'narradorVirtual:voto': (juego, yo) => (enSuTurno(juego, yo, 'defensa') ? null : 'Ahora no te toca defenderte.'),
  // Listo para pasar a la noche; en medio de una nominación, no: se decide al acabarla
  'narradorVirtual:listo': ({ partida, narrador }, yo) =>
    narrador.actual()?.etapa === 'nominaciones' &&
    !partida.nominaciones.nominacion() &&
    !!partida.jugadorDe(yo.id) &&
    !narrador.actual()!.listos.includes(yo.id)
      ? null
      : 'Ahora no hay que decir si estás listo.',
  // Ya no está listo: quiere seguir nominando (quien ya ha nominado hoy, no)
  'narradorVirtual:seguirNominando': (juego, yo) => {
    const listos = juego.narrador.actual()?.listos ?? [];
    const jugador = juego.partida.jugadorDe(yo.id);
    const puede = nominandoSinNominacion(juego) && !!jugador && !jugador.muerto && listos.includes(yo.id) && !nominoHoy(juego, jugador.id);
    return puede ? null : 'Ahora no puedes dejar de estar listo.';
  },
  // Las declaraciones del día: sus permisos son los suyos (ver noPuedeDeclarar)
  ...Object.fromEntries(DECLARACIONES_DIA.map((d) => [usoDeDeclarar(d.id), ((juego, yo) => noPuedeDeclarar(d, juego, yo)) as Permiso])),
};

/** El uso de lo que pide un jugador en su turno del día. */
export const USO_DE_TURNO: Record<AccionJugador, UsoNarradorVirtual> = {
  nominar: 'narradorVirtual:nominar',
  defensa: 'narradorVirtual:defensa',
  voto: 'narradorVirtual:voto',
  listo: 'narradorVirtual:listo',
  seguirNominando: 'narradorVirtual:seguirNominando',
};

/** Lo que espera a que alguien ocupe el asiento de quien se ha ido en plena partida (ms); si no, el Violinista. */
export const ESPERA_ABANDONO_MS = 120_000;

/** Las etapas con la partida en marcha (en las que irse de un asiento la deja coja). */
export const EN_PARTIDA = ['noche', 'privados', 'puestaEnComun', 'nominaciones'];
