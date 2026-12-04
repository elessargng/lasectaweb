/**
 * La constancia de que alguien ha votado, que va al censo (nunca a la urna).
 *
 * `isRevote` indica que sustituye a un voto anulado de la misma persona: su
 * participación ya existe y solo se renueva la huella del censo.
 */
export interface ParticipacionDto {
  proposalId: string;
  userId: string;
  isRevote: boolean;
  censoTokenHash: string;
  /** El día (sin hora) en que votó. */
  votedAt: Date;
}
