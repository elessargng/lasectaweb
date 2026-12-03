import type { PovInputDto } from '../../../dto/web/biblioteca/PovInputDto';
import type { NuevoPovDto } from '../../../dto/web/biblioteca/NuevoPovDto';
import { idVideoYoutube } from './youtube';

/**
 * Los POV de una partida, comprobados y listos para guardar: cada uno con su
 * jugador, su personaje y su vídeo. Los que no traen id reciben uno nuevo (nuevoId).
 */
export function prepararPovs(povs: PovInputDto[], nuevoId: () => string): NuevoPovDto[] {
  return povs.map((p, index) => {
    if (!p.name || p.name.trim() === '') {
      throw new Error(`El nombre del jugador en el POV #${index + 1} es obligatorio.`);
    }
    if (!p.character || p.character.trim() === '') {
      throw new Error(`El personaje en el POV #${index + 1} es obligatorio.`);
    }
    if (!p.youtubeUrl || p.youtubeUrl.trim() === '') {
      throw new Error(`El enlace de YouTube en el POV #${index + 1} es obligatorio.`);
    }

    return {
      id: p.id || nuevoId(),
      name: p.name.trim(),
      sectaUserId: p.sectaUserId || null,
      initialAlignment: p.initialAlignment || 'bueno',
      character: p.character.trim(),
      characterType: p.characterType || 'aldeano',
      youtubeUrl: p.youtubeUrl.trim(),
      youtubeId: idVideoYoutube(p.youtubeUrl.trim()),
      position: p.position !== undefined ? p.position : index
    };
  });
}
