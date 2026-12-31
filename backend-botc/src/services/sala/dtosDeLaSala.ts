import type { JugadorDto } from '../../dto/JugadorDto';
import type { NarradorVirtualDto } from '../../dto/NarradorVirtualDto';
import type { ParticipanteDto } from '../../dto/ParticipanteDto';
import type { ConversacionDto } from '../../dto/sala/ConversacionDto';
import type { InvitacionDto } from '../../dto/sala/InvitacionDto';
import type { Conversacion, Invitacion } from '../../models/conversaciones';
import type { EstadoNarradorVirtual } from '../../models/narradorVirtual/NarradorVirtual';
import { farolesVacios } from '../../models/partida/Faroles';
import type { Jugador } from '../../models/partida/Jugador';
import type { Partida } from '../../models/partida/Partida';
import type { Participante } from '../../models/sala/Participantes';
import { usuarioDe, type EstadoAccesoGrimorio } from '../../models/sala/persona';

/** Solo esos campos de algo: lo demás (lo que el modelo guarda para sí) no sale. */
export const soloCampos = <T extends object, K extends keyof T>(x: T, campos: readonly K[]): Pick<T, K> =>
  Object.fromEntries(campos.map((c) => [c, x[c]])) as Pick<T, K>;

/** El Dto de algo que puede no estar (null se queda en null). */
export const siHay = <T, D>(x: T | null, dto: (x: T) => D): D | null => (x === null ? null : dto(x));

/** Un participante, con su acceso al grimorio (es de la partida, no del participante) y si ha pedido narrar. */
export const participanteDto = (p: Participante, accesoGrimorio: EstadoAccesoGrimorio, pideNarrar: boolean): ParticipanteDto => ({
  ...soloCampos(p, ['id', 'nombre', 'avatar', 'rol', 'conectado', 'manoLevantada', 'dosManos', 'formaMano', 'estiloMano', 'sinSonido']),
  persona: { ...p.persona },
  usuarioId: usuarioDe(p.persona),
  accesoGrimorio,
  pideNarrar,
});

/** Un jugador de la plaza, con sus faroles. */
export const jugadorDto = (j: Jugador, faroles: Partida['faroles']): JugadorDto => ({
  ...soloCampos(j, ['id', 'participanteId', 'muerto', 'muertePendiente', 'votoGastado', 'personaje', 'alineamiento']),
  recordatorios: [...j.recordatorios],
  faroles: faroles.deJugador(j),
  farolEnUso: faroles.enUso(j),
});

/**
 * Una ficha sin su personaje ni su alineamiento: así la ven quienes no la juegan ni
 * narran. De las ajenas no se ven el personaje ni los faroles; de ninguna, los recordatorios.
 */
export const sinPersonaje = (a: JugadorDto): JugadorDto => ({
  ...a,
  personaje: null,
  alineamiento: null,
  recordatorios: [],
  faroles: farolesVacios(),
  farolEnUso: null,
});
export const sinRecordatorios = (a: JugadorDto): JugadorDto => ({ ...a, recordatorios: [] });

export const narradorVirtualDto = (n: EstadoNarradorVirtual): NarradorVirtualDto => ({
  ...soloCampos(n, ['id', 'participante', 'creador', 'guion', 'jugadores', 'etapa', 'frase', 'turno']),
  listos: [...n.listos],
});
export const conversacionDto = (c: Conversacion): ConversacionDto => ({ id: c.id, miembros: [...c.miembros], oyentes: [...c.oyentes] });
export const invitacionDto = (i: Invitacion): InvitacionDto => ({ id: i.id, de: i.de, para: i.para, ...(i.conversacion && { conversacion: i.conversacion }) });
