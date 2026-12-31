import type { SalaResumenDto } from '../../dto/sala/SalaResumenDto';
import type { SalaDeJuego } from '../SalaDeJuego';

/** Lo que se ve de una sala en la lista de salas (lo demás, solo dentro). */
export function resumenDeSala(nombre: string, { sala, partida }: SalaDeJuego): SalaResumenDto {
  const jugadores = sala.plaza.jugadores();
  const sentados = jugadores.filter((j) => j.participanteId).length;
  const { momento, numero } = partida.fases.actual();
  const guion = partida.guion.actual()?.nombre ?? null;
  return { nombre, jugadores: sentados, asientos: jugadores.length, fase: { momento, numero }, guion };
}
