import type { VersionOrigin } from '../../../models/web/codice/codice';

/** Un texto nuevo para una norma. */
export interface NuevaVersionCodiceDto {
  ruleId: string;
  body: string;
  bullets: string[];
  /**
   * 'fundacional' (anterior a La Plaza, sin votación) o 'votacion' (aprobada
   * en una votación de La Plaza).
   */
  origin: VersionOrigin;
  proposalId?: string;
  /** Huella final de la votación, para ligar la versión a su origen. */
  proposalFinalHash?: string;
  changeNote?: string;
}
