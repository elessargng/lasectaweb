import { NPC_TOR } from '../../models/partida/personajesEspeciales';
import type { Partida } from '../../models/partida/Partida';
import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import { configuracionDto, despertarDto, nominacionDto, senalamientoDto } from './dtosDeLaPartida';
import { jugadorDto, narradorVirtualDto, participanteDto, siHay } from './dtosDeLaSala';

/** Quién está y cómo está la plaza: los participantes, los jugadores con sus faroles, y la calavera y las notas del grimorio. */
const deLaPlaza = ({ sala, partida }: SalaDeJuego) => ({
  participantes: sala.participantes.participantes().map((p) => participanteDto(p, partida.acceso.de(p.id), sala.participantes.solicitudes.pide(p.id))),
  plaza: partida.plaza().map((j) => jugadorDto(j, partida.faroles)),
  calavera: partida.grimorio.marca.calavera(),
  notas: partida.grimorio.notas.todas(),
  configuracion: configuracionDto(partida.configuracion.actual()),
  fase: partida.fases.actual(),
});

const delDia = (partida: Partida) => ({
  nominacion: siHay(partida.nominaciones.nominacion(), nominacionDto),
  /** Votación secreta (Organ Grinder): lo que no ve quien no ve el grimorio. */
  secreta: partida.reglas.voto.votacionSecreta(),
  gastadosAlVotar: partida.nominaciones.votacion.gastadosAlVotar(),
  votaciones: partida.cronista.votaciones(),
  senalamiento: siHay(partida.senalamientos.senalamiento(), senalamientoDto),
  revelacion: partida.revelacion.revelacion(),
});

const deLaNoche = (partida: Partida) => ({
  despertares: partida.despertares.despertares().map(despertarDto),
  recordatoriosNoche: partida.recordatoriosNoche.todos(),
  /** Con Tor, los jugadores no saben quiénes son hasta que mueren. */
  tor: partida.npcs.activo(NPC_TOR),
  /** Con el Gardener, mientras el narrador no los entregue, nadie ve ningún personaje (tampoco el suyo ni los viajeros). */
  retenidas: partida.entregas.fichasRetenidas(),
});

const deLaPreparacion = ({ partida, narrador }: SalaDeJuego) => ({
  distribucion: partida.bolsa.reparto.distribucion(),
  bolsa: partida.bolsa.fichas(),
  faroles: partida.faroles.faroles(),
  npcs: partida.npcs.npcs(),
  narradorVirtual: siHay(narrador.actual(), narradorVirtualDto),
});

/** Lo que se lee de la sala igual para todos, una vez por difusión (luego cada uno ve una parte). */
export const leerSala = (juego: SalaDeJuego) => ({
  ...deLaPlaza(juego),
  ...delDia(juego.partida),
  ...deLaNoche(juego.partida),
  ...deLaPreparacion(juego),
  ahora: Date.now(),
});

export type LecturaSala = ReturnType<typeof leerSala>;

/** Cómo mira la partida un participante: su papel y lo que se le esconde. */
export interface Mirada {
  yo: Participante;
  narra: boolean;
  /** Narra, o es un visitante con el grimorio concedido. */
  veGrimorio: boolean;
  /** Votación secreta y no ve el grimorio. */
  ocultarVotos: boolean;
  /** Además hay abierta una nominación (las expulsiones no se esconden). */
  ocultarVotacion: boolean;
}
