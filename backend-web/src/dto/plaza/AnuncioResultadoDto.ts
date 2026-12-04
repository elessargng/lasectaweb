/** Lo que se anuncia de una votación al cerrarse. */
export interface AnuncioResultadoDto {
  proposalId: string;
  title: string;
  outcome: 'aprobada' | 'rechazada';
  closeReason?: 'plazo' | 'via_rapida';
  closedAt: Date;
  si: number;
  no: number;
  participantes: number;
  finalHash: string;
  /** Si el registro superaba la verificación en el momento de anunciarlo. */
  verified: boolean;
  verificationProblem?: string;
  /** Qué cambia en el Códice, si es un edicto. */
  change?: {
    action: 'crear' | 'modificar' | 'derogar';
    /** Norma afectada ("norma 3.2") o destino ("sección 3 · Título"). */
    where: string;
    body?: string;
    bullets?: string[];
  };
}
