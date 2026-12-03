import type { RitualAttendeeDto } from '../../../../dto/web/rituales/RitualAttendeeDto';
import type { InscripcionRitualDto } from '../../../../dto/web/rituales/InscripcionRitualDto';

/** Quién se apunta a los rituales. */
export interface IRitualSignupRepository {
  /** La gente apuntada a esos rituales, en el orden en que se apuntó. */
  listForRituals(ritualIds: string[]): Promise<Map<string, RitualAttendeeDto[]>>;
  /** Apunta a alguien. Devuelve false si ya estaba apuntado. */
  add(inscripcion: InscripcionRitualDto): Promise<boolean>;
  /** Desapunta a alguien. Devuelve false si no estaba apuntado. */
  remove(inscripcion: InscripcionRitualDto): Promise<boolean>;
}
