/** Lo que se ve de una sala en la lista de salas: quién juega, por dónde va la partida y con qué guion. */
export interface SalaResumenDto {
  /** El nombre de la sala: con él se entra (/botc/nombre). */
  nombre: string;
  /** Cuántos jugadores hay sentados, y cuántos asientos tiene la plaza. */
  jugadores: number;
  asientos: number;
  /** Por dónde va la partida: en preparación, o la noche o el día que sea. */
  fase: { momento: 'preparacion' | 'noche' | 'dia'; numero: number };
  /** El nombre del guion cargado, o null si aún no hay. */
  guion: string | null;
}
