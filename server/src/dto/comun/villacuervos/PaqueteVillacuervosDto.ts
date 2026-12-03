/** Un paquete de traducción (un idioma) de la API de Villacuervos. */
export interface PaqueteVillacuervosDto {
  slug: string;
  name: string;
  language: string | null;
  has_genres: boolean;
}
