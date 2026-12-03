import type { LibraryPovMatchDto } from '../../../../dto/web/biblioteca/LibraryPovMatchDto';
import type { LibraryPovDto } from '../../../../dto/web/biblioteca/LibraryPovDto';
import type { NuevaPartidaPovDto } from '../../../../dto/web/biblioteca/NuevaPartidaPovDto';
import type { CambiosPartidaPovDto } from '../../../../dto/web/biblioteca/CambiosPartidaPovDto';

/** Las partidas POV de La Biblioteca, con el vídeo de cada jugador. */
export interface ILibraryPovMatchRepository {
  getPovMatchById(id: string): Promise<LibraryPovMatchDto | undefined>;
  getAllPovMatches(): Promise<LibraryPovMatchDto[]>;
  getPovsByMatchId(matchId: string): Promise<LibraryPovDto[]>;
  getAllPovs(): Promise<LibraryPovDto[]>;
  createPovMatch(partida: NuevaPartidaPovDto): Promise<LibraryPovMatchDto>;
  /** Lo que no venga se queda como estaba (los POV, si vienen, se sustituyen todos); undefined si no existe. */
  updatePovMatch(id: string, cambios: CambiosPartidaPovDto): Promise<LibraryPovMatchDto | undefined>;
  deletePovMatch(id: string): Promise<boolean>;
}
