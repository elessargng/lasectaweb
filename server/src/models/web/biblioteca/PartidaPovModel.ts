import type { ILibraryPovMatchRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryPovMatchRepository';
import type { LibraryPovMatchDto } from '../../../dto/web/biblioteca/LibraryPovMatchDto';
import type { NuevaPartidaPovDto } from '../../../dto/web/biblioteca/NuevaPartidaPovDto';
import type { CambiosPartidaPovDto } from '../../../dto/web/biblioteca/CambiosPartidaPovDto';

/** Las partidas POV de La Biblioteca, con el vídeo de cada jugador (los prepara prepararPovs). */
export class PartidaPovModel {
  constructor(private readonly partidas: ILibraryPovMatchRepository) {}

  /** La partida, con sus POV. */
  buscar(id: string): Promise<LibraryPovMatchDto | undefined> {
    return this.partidas.getPovMatchById(id);
  }

  todas(): Promise<LibraryPovMatchDto[]> {
    return this.partidas.getAllPovMatches();
  }

  crear(partida: NuevaPartidaPovDto): Promise<LibraryPovMatchDto> {
    return this.partidas.createPovMatch(partida);
  }

  /** Lo que no venga se queda como estaba (los POV, si vienen, se sustituyen todos); undefined si no existe. */
  modificar(id: string, cambios: CambiosPartidaPovDto): Promise<LibraryPovMatchDto | undefined> {
    return this.partidas.updatePovMatch(id, cambios);
  }

  borrar(id: string): Promise<boolean> {
    return this.partidas.deletePovMatch(id);
  }
}
