/** Lo que ha hecho alguien en una partida (como jugador o como narrador), con la partida. */
export interface ParticipacionPartidaDto {
  partidaId: string;
  fecha: string;
  guion: string | null;
  edicion: string | null;
  ganador: 'bueno' | 'malvado';
  dias: number;
  jugadores: number;
  papel: 'jugador' | 'narrador';
  roles: string[];
  rolFinal: string | null;
  alineamientoInicial: 'bueno' | 'malvado' | null;
  alineamientoFinal: 'bueno' | 'malvado' | null;
  gano: boolean | null;
  vivo: boolean | null;
  causas: string[];
  nominaciones: number;
  nominado: number;
  votos: number;
  ejecutado: number;
}
