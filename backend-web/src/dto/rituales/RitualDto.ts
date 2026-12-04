import type { RitualType, RitualManager, RitualStatus, RitualAttendanceMode } from '../../models/rituales/rituals';
import type { RitualPhotoDto } from './RitualPhotoDto';
import type { RitualAttendeeDto } from './RitualAttendeeDto';
import type { RitualSignupListDto } from './RitualSignupListDto';

/** Un ritual (partida online, presencial o evento): los de aquí y los de Villacuervos. */
export interface RitualDto {
  id: string;
  type: RitualType;
  /**
   * Quién gestiona la partida. Solo en las partidas online: las de La Secta se
   * convocan aquí y las de Villacuervos se leen de su API.
   */
  managedBy?: RitualManager;
  title: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  link?: string;
  scriptName?: string;
  maxPlayers?: number;
  storytellerId?: string;
  storytellerUsername?: string;
  /** Cada cuántos días se repite. Solo en las partidas presenciales. */
  recurrenceDays?: number;
  /**
   * Cada cuántos meses se repite, en el mismo día de la semana y la misma
   * posición del mes. Excluyente con recurrenceDays.
   */
  recurrenceMonths?: number;
  recurrenceUntil?: string;
  /** Partida de Villacuervos en la que también se publicó. */
  villacuervosPlayId?: number;
  villacuervosSlug?: string;
  villacuervosUrl?: string;
  /**
   * Listas de inscripción, leídas de Villacuervos en cada consulta: las de sus
   * partidas y las de las partidas de aquí publicadas también allí.
   */
  signupLists?: RitualSignupListDto[];
  /**
   * Si admite que la gente se apunte aquí: las partidas online de La Secta no
   * publicadas en Villacuervos, y las presenciales y los eventos de La Secta.
   */
  signupsEnabled?: boolean;
  /** Con signupsEnabled: si es una inscripción o una intención de asistir. */
  attendanceMode?: RitualAttendanceMode;
  /**
   * Partida online publicada también en Villacuervos pero cuya inscripción se
   * lleva aquí (en La Secta), no en Villacuervos. Si va a false, la gente se
   * apunta en Villacuervos (con sus listas).
   */
  signupsInLaSecta?: boolean;
  /**
   * Gente apuntada, en el orden en que se apuntó. En una serie periódica van
   * las de todas sus repeticiones, cada una con su occurrence.
   */
  attendees?: RitualAttendeeDto[];
  /**
   * Evento gestionado: quien se apunta queda pendiente hasta que la organización
   * acepta su inscripción. En attendees solo van las aceptadas, en el orden en que
   * se aceptaron.
   */
  managedSignups?: boolean;
  /**
   * En un evento gestionado, las solicitudes pendientes que puede ver quien lo pide:
   * todas (en el orden en que se pidieron) si organiza; la suya, si la tiene.
   */
  pendingAttendees?: RitualAttendeeDto[];
  /** Si quien lo pide organiza el evento gestionado: acepta, rechaza e inscribe. */
  canManageSignups?: boolean;
  /** Solo en los eventos y las partidas presenciales: las fotos que puede ver quien lo pide, en el orden en que se subieron. */
  photos?: RitualPhotoDto[];
  status: RitualStatus;
  createdBy: string;
  createdByUsername?: string;
  createdAt: string;
  updatedAt?: string;
  /**
   * De dónde sale el ritual. Los de Villacuervos se leen de su API y no se
   * pueden editar desde aquí.
   */
  source: 'secta' | 'villacuervos';
}
