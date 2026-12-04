/**
 * Una foto de un evento o de una partida presencial, que sube cualquier persona
 * registrada (antes, durante o después): lo que se ve en ella (para quien no la ve)
 * y si la ve todo el mundo o solo quien la subió.
 */
export interface RitualPhotoDto {
  id: string;
  src: string;
  alt: string;
  public: boolean;
  uploadedBy: string;
  uploadedByUsername?: string;
  uploadedAt: string;
  /** En una serie periódica, el inicio (ISO) de la repetición a la que pertenece. */
  occurrence?: string;
}
