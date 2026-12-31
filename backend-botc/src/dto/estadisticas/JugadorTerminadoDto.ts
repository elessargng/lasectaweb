import type { Alineamiento } from '../../models/partida/alineamiento';

/** Lo de un jugador con cuenta en una partida terminada, tal como se guarda. */
export interface JugadorTerminadoDto {
  userId: string;
  /** Los roles con los que ha empezado la partida o algún día, sin repetir, por orden. */
  roles: string[];
  rolFinal: string | null;
  alineamientoInicial: Alineamiento | null;
  alineamientoFinal: Alineamiento | null;
  gano: boolean | null;
  vivo: boolean | null;
  /** Las causas de final (CAUSAS_FIN_PARTIDA) de los roles que ha jugado. */
  causas: string[];
  nominaciones: number;
  nominado: number;
  votos: number;
  ejecutado: number;
}
