/** Lo que necesita Clocktower online de una cuenta de la web: su nombre, su avatar y si sus estadísticas son públicas. */
export interface CuentaDto {
  userId: string;
  username: string;
  profilePicture: string | null;
  estadisticasPublicas: boolean;
}
