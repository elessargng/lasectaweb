/**
 * Una foto de un evento, que sube cualquier persona registrada (antes, durante o
 * después): lo que se ve en ella (para quien no la ve) y si la ve todo el mundo o
 * solo quien la subió.
 */
export interface RitualPhotoDto {
  id: string;
  src: string;
  alt: string;
  public: boolean;
  uploadedBy: string;
  uploadedByUsername?: string;
  uploadedAt: string;
}
