/** El guion ya cargado en la sala, en lugar de uno de los predeterminados. */
export const GUION_DE_LA_SALA = 'sala';

/** Un guion que puede llevar el narrador virtual: uno predeterminado (su id) o el de la sala (GUION_DE_LA_SALA), y con cuántos jugadores se llena su bolsa. */
export interface GuionNarrable {
  id: string;
  nombre: string;
  jugadores: number[];
}
