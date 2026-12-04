import type { IRitualSignupRepository } from '../../interfaces/repositories/rituales/IRitualSignupRepository';
import type { InscripcionGuardadaDto } from '../../dto/rituales/InscripcionGuardadaDto';
import type { InscripcionRitualDto } from '../../dto/rituales/InscripcionRitualDto';

/** Quién se apunta a cada ritual (o a cada repetición, en una serie). */
export class InscripcionRitualModel {
  constructor(private readonly inscripciones: IRitualSignupRepository) {}

  /** Los apuntados a cada uno de esos rituales (con cuándo se aceptaron, en un evento gestionado). */
  deRituales(ritualIds: string[]): Promise<Map<string, InscripcionGuardadaDto[]>> {
    return this.inscripciones.listForRituals(ritualIds);
  }

  /** La inscripción de alguien, si la tiene. */
  buscar(inscripcion: InscripcionRitualDto): Promise<{ acceptedAt?: string } | undefined> {
    return this.inscripciones.find(inscripcion);
  }

  /** Apunta; false si ya estaba apuntado. */
  apuntar(inscripcion: InscripcionRitualDto): Promise<boolean> {
    return this.inscripciones.add(inscripcion);
  }

  /** En un evento gestionado, da por buena la inscripción (y la crea si no la pidió); false si ya lo estaba. */
  aceptar(inscripcion: InscripcionRitualDto): Promise<boolean> {
    return this.inscripciones.accept(inscripcion);
  }

  /** Desapunta; false si no estaba apuntado. */
  desapuntar(inscripcion: InscripcionRitualDto): Promise<boolean> {
    return this.inscripciones.remove(inscripcion);
  }
}
