/** Alguien apuntado a un ritual (en una serie, a una de sus repeticiones; vacío en una partida suelta). */
export interface InscripcionRitualDto {
  ritualId: string;
  occurrence: string;
  userId: string;
}
