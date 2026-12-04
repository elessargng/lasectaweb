import type { RitualDto } from '../../dto/rituales/RitualDto';
import type { RitualAttendeeDto } from '../../dto/rituales/RitualAttendeeDto';
import type { InscripcionGuardadaDto } from '../../dto/rituales/InscripcionGuardadaDto';
import { esGestionado } from './rituals';
import type { RitualSignupCandidateDto } from '../../dto/rituales/RitualSignupCandidateDto';
import { esAdmin, organiza } from '../usuarios/roles';

/** Una cuenta (o nadie) que mira o actúa sobre un evento. */
type Cuenta = { id: string; roles?: readonly string[] } | null | undefined;

/**
 * Comprueba que alguien se puede apuntar o desapuntar de esa partida (o de esa
 * repetición, en una serie) en este momento, y devuelve la clave de la
 * repetición ('' si no es una serie).
 */
export function repeticionAApuntarse(ritual: RitualDto, rawOccurrence: unknown, ahora: number): string {
  if (!ritual.signupsEnabled) {
    throw new Error(
      ritual.villacuervosPlayId
        ? 'A esta partida se apunta uno en Villacuervos.'
        : 'A este ritual no se puede apuntar uno desde aquí.'
    );
  }
  const intention = ritual.attendanceMode === 'intencion';
  // Un evento (gestionado o no) admite apuntarse hasta que termina, como la intención de ir
  const hastaElFinal = intention || !!ritual.managedSignups;
  if (ritual.status === 'cancelado') {
    throw new Error(intention ? 'El ritual está cancelado.' : 'La partida está cancelada.');
  }

  const series = !!(ritual.recurrenceDays || ritual.recurrenceMonths);
  let occurrence = '';
  let startsAt = new Date(ritual.startsAt);
  if (series) {
    const date = new Date(String(rawOccurrence ?? ''));
    if (isNaN(date.getTime())) {
      throw new Error('Indica a qué partida de la serie te apuntas.');
    }
    if (date < startsAt || (ritual.recurrenceUntil && date > new Date(ritual.recurrenceUntil))) {
      throw new Error('Esa fecha no pertenece a la serie.');
    }
    occurrence = date.toISOString();
    startsAt = date;
  }
  // La inscripción se cierra al empezar; la intención de ir, al terminar, para
  // que en unas jornadas de varios días se pueda avisar a mitad.
  const duration = ritual.endsAt ? new Date(ritual.endsAt).getTime() - new Date(ritual.startsAt).getTime() : 0;
  const closesAt = startsAt.getTime() + (hastaElFinal ? Math.max(0, duration) : 0);
  if (closesAt <= ahora) {
    throw new Error(hastaElFinal ? 'El ritual ya ha terminado.' : 'La partida ya ha empezado.');
  }
  return occurrence;
}

/** Lo que se contesta a quien se apunta dos veces. */
export function yaApuntado(ritual: RitualDto): string {
  if (ritual.managedSignups) return 'Ya habías pedido la inscripción.';
  return ritual.attendanceMode === 'intencion' ? 'Ya habías dicho que quieres asistir.' : 'Ya estás apuntado a esta partida.';
}

/** Lo que se contesta a quien se desapunta sin estar apuntado. */
export function noApuntado(ritual: RitualDto): string {
  return ritual.attendanceMode === 'intencion' ? 'No habías dicho que quisieras asistir.' : 'No estabas apuntado a esta partida.';
}

/**
 * En un evento gestionado uno mismo solo retira una solicitud pendiente: una
 * inscripción aceptada (ya pagada, por lo general) la quita la organización.
 */
export function comprobarQuePuedeRetirarse(ritual: RitualDto, suya: { acceptedAt?: string } | undefined): void {
  if (ritual.managedSignups && suya?.acceptedAt) {
    throw new Error('Tu inscripción ya está confirmada: para borrarte, habla con quien organiza el evento.');
  }
}

/** Si alguien organiza un evento gestionado: quien lo convocó, o un administrador. */
export function organizaEvento(ritual: Pick<RitualDto, 'createdBy'>, cuenta: Cuenta): boolean {
  return !!cuenta && (ritual.createdBy === cuenta.id || esAdmin(cuenta));
}

/**
 * Lo que ve cada cual de la gente apuntada a un evento gestionado. Todo el mundo ve solo
 * las inscripciones aceptadas, en el orden en que se aceptaron; quien organiza ve además
 * las pendientes (en el orden en que se pidieron), y quien tiene la suya pendiente, la suya.
 */
export function repartirInscripciones(
  guardadas: InscripcionGuardadaDto[],
  ritual: Pick<RitualDto, 'createdBy'>,
  cuenta: Cuenta
): { attendees: RitualAttendeeDto[]; pendingAttendees: RitualAttendeeDto[]; canManageSignups: boolean } {
  const organiza = organizaEvento(ritual, cuenta);
  const attendees = guardadas
    .filter((r) => r.acceptedAt)
    .sort((a, b) => (a.acceptedSeq ?? 0) - (b.acceptedSeq ?? 0))
    .map(sinOrden);
  const pendingAttendees = guardadas.filter((r) => !r.acceptedAt && (organiza || r.userId === cuenta?.id)).map(sinOrden);
  return { attendees, pendingAttendees, canManageSignups: organiza };
}

/** Un evento gestionado lo gestiona quien lo organiza; si no, el error que corresponda. */
export function comprobarGestion(ritual: RitualDto | undefined, cuenta: Cuenta): asserts ritual is RitualDto {
  if (!ritual) throw new Error('El ritual no existe.');
  if (!esGestionado(ritual)) throw new Error('Este ritual no tiene la inscripción gestionada.');
  if (!organizaEvento(ritual, cuenta)) {
    throw new Error('Acceso denegado. Solo quien organiza el evento gestiona su inscripción.');
  }
}

/** A quién puede inscribir la organización: las cuentas confirmadas que aún no están inscritas, por nombre. */
export function candidatosAInscribir(
  cuentas: { id: string; username: string; profilePicture?: string | null; isConfirmed: boolean }[],
  guardadas: InscripcionGuardadaDto[]
): RitualSignupCandidateDto[] {
  const inscritas = new Set(guardadas.filter((a) => a.acceptedAt).map((a) => a.userId));
  return cuentas
    .filter((u) => u.isConfirmed && !inscritas.has(u.id))
    .map((u) => ({ id: u.id, username: u.username, profilePicture: u.profilePicture ?? undefined }))
    .sort((a, b) => a.username.localeCompare(b.username, 'es'));
}

/** Modifica o cancela un ritual quien lo convocó, o quien organiza la comunidad (narración y administración). */
export function puedeCambiarRitual(ritual: Pick<RitualDto, 'createdBy'>, cuenta: Cuenta): boolean {
  return !!cuenta && (ritual.createdBy === cuenta.id || organiza(cuenta));
}

/** La gente apuntada a lo que no se gestiona: todo el que se apunta cuenta, en el orden en que se apuntó. */
export function inscripcionesSinGestion(guardadas: InscripcionGuardadaDto[]): RitualAttendeeDto[] {
  return guardadas.map(({ acceptedSeq: _seq, acceptedAt: _at, ...a }) => a);
}

function sinOrden({ acceptedSeq: _seq, ...attendee }: InscripcionGuardadaDto): RitualAttendeeDto {
  return attendee;
}
