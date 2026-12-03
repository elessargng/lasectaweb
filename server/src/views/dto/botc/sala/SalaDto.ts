import type { DespertarDto } from '../despertar/DespertarDto';
import type { HabilidadNocheDto } from '../despertar/HabilidadNocheDto';
import type { CalaveraDto } from '../grimorio/CalaveraDto';
import type { GrimorioEnviadoDto } from '../grimorio/GrimorioEnviadoDto';
import type { JugadorDto } from '../JugadorDto';
import type { NarradorVirtualDto } from '../NarradorVirtualDto';
import type { ParticipanteDto } from '../ParticipanteDto';
import type { ConfiguracionDto } from '../partida/ConfiguracionDto';
import type { NominacionDto } from '../partida/NominacionDto';
import type { RelojDto } from '../partida/RelojDto';
import type { RevelacionDto } from '../partida/RevelacionDto';
import type { SenalamientoDto } from '../partida/SenalamientoDto';
import type { ConversacionDto } from './ConversacionDto';
import type { InvitacionDto } from './InvitacionDto';
import type { RepartoDto } from './RepartoDto';
import type { Distribucion } from '../../../interfaces/botc/partida/Distribucion';
import type { Fase } from '../../../interfaces/botc/partida/Fase';
import type { RegistroVotacion } from '../../../interfaces/botc/partida/RegistroVotacion';

/** El largo máximo de la nota del narrador sobre un jugador. */
export const SALA_NOTA_LARGO_MAX = 500;

/** Lo que el servidor manda a cada cliente cada vez que cambia la sala. */
export interface SalaDto {
  /** El narrador virtual, si lo hay. */
  narradorVirtual: NarradorVirtualDto | null;
  /**
   * Quien tiene la palabra en la plaza (el narrador virtual, al nominar): los demás
   * jugadores tienen el micrófono cerrado. null: hablan todos.
   */
  palabra: string | null;
  participantes: ParticipanteDto[];
  /**
   * Los jugadores de la plaza, en orden: el asiento N es plaza[N-1], el primero a
   * las 12 y siguiendo como las agujas del reloj.
   */
  plaza: JugadorDto[];
  /** Quién lleva la calavera, o null. Para todos (en una votación secreta, sin los votos). */
  calavera: CalaveraDto | null;
  /**
   * Las notas del narrador sobre los jugadores (por id de jugador; sin nota, no
   * está). Son del grimorio: solo para los narradores y quien ve el grimorio.
   */
  notas: Record<string, string>;
  configuracion: ConfiguracionDto;
  nominacion: NominacionDto | null;
  fase: Fase;
  /** El reparto de personajes de la partida, para todos. */
  distribucion: Distribucion;
  /** Los personajes metidos en la bolsa (ids); solo se manda a los narradores. */
  bolsa: string[];
  /**
   * Los faroles que el narrador ha preparado para el demonio (3 casillas, id de
   * personaje o null). Se mandan a los narradores y a los visitantes.
   */
  faroles: (string | null)[];
  /** Los NPCs de la partida (legendarios y lóricos, ids), en el orden en que se añadieron. Para todos. */
  npcs: string[];
  /** Lo que se sabe del reparto (ver RepartoDto); solo se manda a los narradores. */
  reparto: RepartoDto | null;
  /**
   * Con todos los personajes puestos, los que no van en la bolsa y probablemente
   * están en juego porque el reparto no cuadra (el Borracho, la Marioneta). Para
   * quien ve el grimorio.
   */
  probables: string[];
  /**
   * El narrador ha pedido silencio (con el Bibliotecario del Infierno en juego):
   * los jugadores no pueden emitir su micrófono, ni en la plaza ni en las
   * conversaciones. Para todos.
   */
  silencio: boolean;
  /**
   * El Voudon está vivo: solo votan él y los muertos (sin gastar su voto) y basta
   * con 1 voto. Para todos (es un viajero: público).
   */
  voudon: boolean;
  /** La Institutriz está viva: los jugadores solo conversan en privado con sus vecinos. Para todos. */
  institutriz: boolean;
  /** Las reglas del Bootlegger: las del guion o las que ha escrito el narrador. Para todos. */
  bootlegger: string[];
  /** El personaje bueno que el narrador ha nombrado con el Storm Catcher (id), o null. Para todos. */
  rolStormcatcher: string | null;
  /**
   * Con el Gardener: los personajes ya repartidos aún no se entregan (los jugadores
   * no ven ni el suyo) hasta que el narrador pulsa el Gardener. Para todos.
   */
  fichasRetenidas: boolean;
  /** Revelando el grimorio (final de la partida), o null. */
  revelacion: RevelacionDto | null;
  /**
   * Hora del servidor (ms) del último gong del narrador («¡regresad a la plaza!»),
   * o null. Al cambiar, suena y se ve el aviso. Para todos.
   */
  gong: number | null;
  /** El reloj del narrador (una cuenta atrás con un mensaje), o null. Para todos. */
  reloj: RelojDto | null;
  /**
   * El señalamiento en curso (o ya congelado), o null. De día, para todos; de
   * noche, para los narradores, quien ve el grimorio y los jugadores que señalan.
   */
  senalamiento: SenalamientoDto | null;
  /** Hay videollamada (cámaras y micrófonos) en esta sala. */
  video: boolean;
  /** Las conversaciones privadas en curso (todos ven quién habla con quién, no qué). */
  conversaciones: ConversacionDto[];
  /** Las invitaciones a conversar que ha hecho o recibido quien recibe el mensaje. */
  invitaciones: InvitacionDto[];
  /** Hora del servidor (ms) al mandar el estado: el cliente la usa para la cuenta atrás. */
  ahora: number;
  /** Registro de nominaciones y votaciones (en orden); solo se manda a los narradores. */
  votaciones: RegistroVotacion[];
  /**
   * Fichas recordatorio (estrella) del orden de noche que los narradores han
   * quitado (false) o puesto (true) a mano, por id de personaje o 'esbirros' /
   * 'demonios'; las demás son las automáticas. Solo se manda a los narradores.
   */
  recordatoriosNoche: Record<string, boolean>;
  /**
   * Lo que deshace «Deshacer»: el caso de uso del último paso de la partida (ver
   * Historia), o null si no hay nada. Solo se manda a los narradores.
   */
  deshacer: string | null;
  /** Los despertares: todos, para los narradores; el de su asiento, para un jugador; ninguno, para los demás. */
  despertares: DespertarDto[];
  /** El despertar guiado de cada fila del orden de noche (ver HabilidadNocheDto). Solo para los narradores. */
  habilidadesNoche: HabilidadNocheDto[];
  /**
   * El Imp se ha elegido a sí mismo: el narrador tiene que decir quién es el nuevo
   * (el asiento del que muere), o null. Solo para los narradores.
   */
  nuevoImp: string | null;
  /**
   * El grimorio que el narrador ha enviado (el último) a quien recibe el mensaje,
   * si está sentado en el asiento al que se envió (el Espía, la Viuda); si no, null.
   */
  grimorioRecibido: GrimorioEnviadoDto | null;
  /** id del participante que recibe el mensaje. */
  yo: string;
  /** Lo que puede pedir ahora quien recibe el mensaje (los nombres de sus eventos: ver los servicios de services/botc). */
  acciones: string[];
}
