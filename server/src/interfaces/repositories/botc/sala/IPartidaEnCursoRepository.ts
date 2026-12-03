import type { PartidaEnCursoDto } from '../../../../dto/botc/sala/PartidaEnCursoDto';

/** Dónde se guarda la partida en curso de la sala para recuperarla tras un reinicio (ver SalaService.recuperar). */
export interface IPartidaEnCursoRepository {
  /** La guardada, o null si no hay. */
  leer(): Promise<PartidaEnCursoDto | null>;
  guardar(partida: PartidaEnCursoDto): Promise<void>;
}
