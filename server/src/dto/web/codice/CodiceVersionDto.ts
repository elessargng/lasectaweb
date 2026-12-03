import type { VersionOrigin } from '../../../models/web/codice/codice';

/** Una versión del texto de una norma. Nunca se modifica: cambiar la norma añade otra. */
export interface CodiceVersionDto {
  id: string;
  ruleId: string;
  version: number;
  body: string;
  bullets: string[];
  /** Votación que la aprobó. Ausente en versiones fundacionales. */
  proposalId?: string;
  origin: VersionOrigin;
  changeNote?: string;
  createdAt: Date;
  /** Huella de la versión anterior de esta norma. Encadena el histórico. */
  prevHash?: string;
  /** Huella de esta versión. Alterar su texto la invalida. */
  hash?: string;
  /** Huella final de la votación que la aprobó. Liga el texto a su origen. */
  proposalFinalHash?: string;
}
