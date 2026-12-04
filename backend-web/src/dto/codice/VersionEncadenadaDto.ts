/**
 * Una versión tal y como entra en su huella, para comprobar la cadena. La fecha
 * va como se guardó, sin pasar por Date.
 */
export interface VersionEncadenadaDto {
  ruleId: string;
  version: number;
  body: string;
  bullets: string[];
  origin: string;
  proposalId?: string;
  proposalFinalHash?: string;
  createdAt: string;
  prevHash: string;
  hash: string;
}
