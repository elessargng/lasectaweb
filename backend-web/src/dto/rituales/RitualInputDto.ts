import type { RitualType, RitualManager, RitualStatus } from '../../models/rituales/rituals';

/** Lo que se puede dar al convocar o editar un ritual. */
export interface RitualInputDto {
  type: RitualType;
  managedBy?: RitualManager | null;
  title: string;
  description?: string | null;
  startsAt: string;
  endsAt?: string | null;
  location?: string | null;
  link?: string | null;
  scriptName?: string | null;
  maxPlayers?: number | null;
  storytellerId?: string | null;
  recurrenceDays?: number | null;
  recurrenceMonths?: number | null;
  recurrenceUntil?: string | null;
  status?: RitualStatus;
  /** Al crear una online publicada también en Villacuervos: llevar aquí la inscripción. */
  signupsInLaSecta?: boolean;
  /** Solo en los eventos: la organización acepta cada inscripción. */
  managedSignups?: boolean;
}
