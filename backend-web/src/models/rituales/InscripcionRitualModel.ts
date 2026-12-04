import type { IRitualSignupRepository } from '../../interfaces/repositories/rituales/IRitualSignupRepository';
import type { RitualAttendeeDto } from '../../dto/rituales/RitualAttendeeDto';
import type { InscripcionRitualDto } from '../../dto/rituales/InscripcionRitualDto';

/** Quién se apunta a cada ritual (o a cada repetición, en una serie). */
export class InscripcionRitualModel {
  constructor(private readonly inscripciones: IRitualSignupRepository) {}

  /** Los apuntados a cada uno de esos rituales. */
  deRituales(ritualIds: string[]): Promise<Map<string, RitualAttendeeDto[]>> {
    return this.inscripciones.listForRituals(ritualIds);
  }

  /** Apunta; false si ya estaba apuntado. */
  apuntar(inscripcion: InscripcionRitualDto): Promise<boolean> {
    return this.inscripciones.add(inscripcion);
  }

  /** Desapunta; false si no estaba apuntado. */
  desapuntar(inscripcion: InscripcionRitualDto): Promise<boolean> {
    return this.inscripciones.remove(inscripcion);
  }
}
