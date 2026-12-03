import type { InitialAlignment, CharacterType } from '../../../models/web/biblioteca/library';

/** Un POV tal como llega (el id, si ya existía). */
export interface PovInputDto {
  id?: string;
  name: string;
  sectaUserId?: string | null;
  initialAlignment: InitialAlignment;
  character: string;
  characterType: CharacterType;
  youtubeUrl: string;
  position?: number;
}
