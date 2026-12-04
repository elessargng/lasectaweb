import type { InitialAlignment, CharacterType } from '../../models/biblioteca/library';

/** El vídeo de un jugador en una partida POV. */
export interface LibraryPovDto {
  id: string;
  matchId: string;
  name: string;
  sectaUserId?: string | null;
  initialAlignment: InitialAlignment;
  character: string;
  characterType: CharacterType;
  youtubeUrl: string;
  youtubeId?: string | null;
  position: number;
}
