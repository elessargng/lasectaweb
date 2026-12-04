/** Un perfil de configuración de la sala: un nombre y los datos (JSON). */
export interface PerfilSalaDto {
  id: number;
  nombre: string;
  datos: unknown;
  actualizadoEn: string;
}
