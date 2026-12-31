import type { PartidaEnCursoDto } from '../../../dto/sala/PartidaEnCursoDto';

/** Dónde se guarda la partida en curso de cada sala para recuperarla tras un reinicio (ver GuardadoSala.recuperar). */
export interface IPartidaEnCursoRepository {
  /** La guardada de esa sala, o null si no hay. */
  leer(sala: string): Promise<PartidaEnCursoDto | null>;
  /** Si la sala ya no existe (se ha cerrado), no guarda nada. */
  guardar(sala: string, partida: PartidaEnCursoDto): Promise<void>;
}
