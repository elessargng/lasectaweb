/** Una sala abierta, como se guarda: su nombre (el de su enlace), quién la creó y cuándo. */
export interface SalaAbiertaDto {
  nombre: string;
  /** La cuenta de quien la creó (null: la sala que había antes de que hubiera varias). */
  creadaPor: string | null;
  creada: string;
}
