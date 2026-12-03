/** El perfil público de alguien. */
export interface PerfilPublicoDto {
  userId: string;
  username: string;
  profilePicture: string | null;
  createdAt: string;
  estadisticasPublicas: boolean;
}
