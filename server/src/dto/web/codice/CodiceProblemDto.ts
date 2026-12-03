/** Incidencia encontrada al verificar el Códice. */
export interface CodiceProblemDto {
  /** Norma afectada, o la votación si la norma que creó ya no existe. */
  ruleId: string;
  reference?: string;
  ok: false;
  problem: string;
  brokenAtVersion?: number;
  versionsChecked: number;
}
