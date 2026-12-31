import { enElHistorial, type EntradaDiario, type FotoAsiento } from '../diario';
import type { Alineamiento } from '../alineamiento';
import type { RegistroVotacion } from '../tiposPartida';
import { SeguimientoJugadores } from './SeguimientoJugadores';
import { votaciones } from './votaciones';

/** Lo de un jugador en una partida, tal como se guarda. */
export interface RegistroJugador {
  userId: string;
  /** Los roles con los que ha empezado la partida o algún día, sin repetir, por orden. */
  roles: string[];
  rolFinal: string | null;
  alineamientoInicial: Alineamiento | null;
  alineamientoFinal: Alineamiento | null;
  gano: boolean | null;
  vivo: boolean | null;
  /** Las causas de final (CAUSAS_FIN_PARTIDA) de los roles que ha jugado. */
  causas: string[];
  nominaciones: number;
  nominado: number;
  votos: number;
  ejecutado: number;
}

/** Un asiento de la mesa al terminar la partida (con cuenta o sin ella), para el historial. */
export type AsientoPartida = FotoAsiento;

/** Una partida terminada, tal como se guarda (ver EstadisticasRepository). */
export interface RegistroPartida {
  /** El id de la partida: si se vuelve a guardar (se deshizo la revelación y se reveló otra vez), sustituye a la guardada. */
  id: string;
  fecha: Date;
  guion: string | null;
  edicion: string | null;
  ganador: Alineamiento;
  /** Hasta qué día (o noche) se jugó. */
  dias: number;
  causas: string[];
  jugadores: RegistroJugador[];
  /** Los narradores con cuenta. */
  narradores: string[];
  /** La mesa entera, los nombres de quienes narraban, los NPCs y las nominaciones (para el historial). */
  mesa: AsientoPartida[];
  narradoresNombres: string[];
  npcs: string[];
  votaciones: RegistroVotacion[];
  /** Lo que se enseña en el historial (ver partida/diario, enElHistorial). */
  diario: EntradaDiario[];
}

type Final = Extract<EntradaDiario, { tipo: 'final' }>;

/** Lo que dice el final de la partida. */
function cabecera(fin: Final): Pick<RegistroPartida, 'fecha' | 'guion' | 'edicion' | 'ganador' | 'dias' | 'causas'> {
  const { guion, edicion, ganador } = fin;
  return { fecha: new Date(fin.hora), guion, edicion, ganador, dias: fin.fase.numero, causas: fin.causas.map((c) => c.id) };
}

/** La mesa entera y lo que se enseña en el historial. */
function historial(fin: Final, diario: readonly EntradaDiario[]): Pick<RegistroPartida, 'mesa' | 'narradoresNombres' | 'npcs' | 'votaciones' | 'diario'> {
  const narradoresNombres = fin.narradores.map((n) => n.nombre);
  return { mesa: fin.plaza, narradoresNombres, npcs: fin.npcs, votaciones: votaciones(diario), diario: diario.filter(enElHistorial) };
}

/**
 * Una partida terminada, para guardarla, sacada de su diario (que acaba en «final»):
 * lo de cada jugador con cuenta (ver SeguimientoJugadores), la mesa, las votaciones
 * y lo que se enseña en el historial. null si no acaba en «final» o si no hay nadie
 * con cuenta.
 */
export function resumenPartida(id: string, diario: readonly EntradaDiario[]): RegistroPartida | null {
  const fin = diario[diario.length - 1];
  if (fin?.tipo !== 'final') return null;
  const seguimiento = new SeguimientoJugadores();
  for (const e of diario) seguimiento.leer(e);
  const jugadores = seguimiento.jugadores(fin);
  const narradores = fin.narradores.map((n) => n.userId).filter((u): u is string => !!u);
  if (jugadores.length === 0 && narradores.length === 0) return null;
  return { id, ...cabecera(fin), jugadores, narradores, ...historial(fin, diario) };
}
