import type { ParticipanteHistorialDto } from './ParticipanteHistorialDto';

/** La persona cuyo historial es, en una partida, con los logros que le cuentan (sus causas; las que exigen ganar, si ganó). */
export interface ParticipanteConLogrosDto extends ParticipanteHistorialDto {
  logros: string[];
}
