import type { InscripcionGuardadaDto } from '../../../dto/rituales/InscripcionGuardadaDto';
import type { InscripcionRitualDto } from '../../../dto/rituales/InscripcionRitualDto';

/** Quién se apunta a los rituales. */
export interface IRitualSignupRepository {
  /** La gente apuntada a esos rituales, en el orden en que se apuntó (con cuándo se aceptó, en un evento gestionado). */
  listForRituals(ritualIds: string[]): Promise<Map<string, InscripcionGuardadaDto[]>>;
  /** La inscripción de alguien, si la tiene. */
  find(inscripcion: InscripcionRitualDto): Promise<{ acceptedAt?: string } | undefined>;
  /** Apunta a alguien. Devuelve false si ya estaba apuntado. */
  add(inscripcion: InscripcionRitualDto): Promise<boolean>;
  /** Da por aceptada la inscripción (y la crea si no la había pedido). Devuelve false si ya estaba aceptada. */
  accept(inscripcion: InscripcionRitualDto): Promise<boolean>;
  /** Desapunta a alguien. Devuelve false si no estaba apuntado. */
  remove(inscripcion: InscripcionRitualDto): Promise<boolean>;
}
