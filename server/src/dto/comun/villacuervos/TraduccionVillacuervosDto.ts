/** La traducción de un rol en un paquete de Villacuervos. */
export interface TraduccionVillacuervosDto {
  role: string;
  name: string;
  ability: string;
  reminders: string | null;
  global_reminders: string | null;
  first_night: string | null;
  other_nights: string | null;
}
