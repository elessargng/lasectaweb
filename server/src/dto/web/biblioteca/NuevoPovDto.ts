import type { InitialAlignment, CharacterType } from '../../../models/web/biblioteca/library';

/** Un POV por guardar, ya comprobado y con el id de su vídeo. */
export interface NuevoPovDto {
  id: string;
  name: string;
  sectaUserId: string | null;
  initialAlignment: InitialAlignment;
  character: string;
  characterType: CharacterType;
  youtubeUrl: string;
  youtubeId: string | null;
  position: number;
}
