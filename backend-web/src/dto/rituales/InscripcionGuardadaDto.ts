import type { RitualAttendeeDto } from './RitualAttendeeDto';

/** Una inscripción tal como se guarda: con el orden en que se aceptó (en un evento gestionado). */
export interface InscripcionGuardadaDto extends RitualAttendeeDto {
  acceptedSeq?: number;
}
