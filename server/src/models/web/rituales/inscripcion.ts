import type { RitualDto } from '../../../dto/web/rituales/RitualDto';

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
  const closesAt = startsAt.getTime() + (intention ? Math.max(0, duration) : 0);
  if (closesAt <= ahora) {
    throw new Error(intention ? 'El ritual ya ha terminado.' : 'La partida ya ha empezado.');
  }
  return occurrence;
}

/** Lo que se contesta a quien se apunta dos veces. */
export function yaApuntado(ritual: RitualDto): string {
  return ritual.attendanceMode === 'intencion' ? 'Ya habías dicho que quieres asistir.' : 'Ya estás apuntado a esta partida.';
}

/** Lo que se contesta a quien se desapunta sin estar apuntado. */
export function noApuntado(ritual: RitualDto): string {
  return ritual.attendanceMode === 'intencion' ? 'No habías dicho que quisieras asistir.' : 'No estabas apuntado a esta partida.';
}
