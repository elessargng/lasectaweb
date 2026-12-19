import type { AsientoPartida } from '../../../models/partida/proyecciones/resumenPartida';
import type { JugadorTerminadoDto } from '../../../dto/estadisticas/JugadorTerminadoDto';
import type { PartidaTerminadaDto } from '../../../dto/estadisticas/PartidaTerminadaDto';
import type { RegistroVotacion } from '../../../models/partida/tiposPartida';
import type { EntradaDiario } from '../../../models/partida/diario';
import type { ParticipacionPartidaDto } from '../../../dto/estadisticas/ParticipacionPartidaDto';
import type { ParticipanteGuardadoDto } from '../../../dto/estadisticas/ParticipanteGuardadoDto';
import type { PartidaGuardadaDto } from '../../../dto/estadisticas/PartidaGuardadaDto';

/** Lo que se guarda en JSON (listas) o en 0 y 1 (sí, no o no se sabe). */
type Leidos = 'roles' | 'causas' | 'gano' | 'vivo';
interface Crudos {
  roles: string | null;
  causas: string | null;
  gano: number | null;
  vivo: number | null;
}
/** Lo de alguien en una partida, como sale de participaciones (con la partida). */
export type FilaParticipacion = Omit<ParticipacionPartidaDto, Leidos> & Crudos;
/** Una fila de sala_partidas_participantes. */
export type FilaParticipante = Omit<ParticipanteGuardadoDto, Leidos> & Crudos & { partidaId: string };
/** Una fila de sala_partidas. */
export interface FilaPartida {
  id: string;
  fecha: string;
  guion: string | null;
  edicion: string | null;
  ganador: 'bueno' | 'malvado';
  dias: number;
  jugadores: number;
  causas: string | null;
  mesa: string | null;
  narradoresNombres: string | null;
  npcs: string | null;
  votaciones: string | null;
  diario: string | null;
}

/** Lo que se guarda en JSON de una partida. */
const EN_JSON = ['causas', 'mesa', 'narradoresNombres', 'npcs', 'votaciones', 'diario'] as const;

/** Las partidas terminadas y sus participantes, de registro a fila y de fila a DTO. */
export class EstadisticasFilas {
  aFilaPartida(r: PartidaTerminadaDto): Record<string, unknown> {
    const { id, guion, edicion, ganador, dias } = r;
    const json = Object.fromEntries(EN_JSON.map((c) => [c, JSON.stringify(r[c])]));
    return { id, fecha: r.fecha.toISOString(), guion, edicion, ganador, dias, jugadores: r.jugadores.length, ...json };
  }

  aFilaJugador(partidaId: string, j: JugadorTerminadoDto): Record<string, unknown> {
    const gano = j.gano === null ? null : Number(j.gano);
    const vivo = j.vivo === null ? null : Number(j.vivo);
    return { ...j, partidaId, papel: 'jugador', roles: JSON.stringify(j.roles), causas: JSON.stringify(j.causas), gano, vivo };
  }

  participacion(f: FilaParticipacion): ParticipacionPartidaDto {
    return { ...f, ...this.leidos(f) };
  }

  participante({ partidaId: _, ...f }: FilaParticipante): ParticipanteGuardadoDto {
    return { ...f, ...this.leidos(f) };
  }

  /** Una partida con los suyos de entre esos participantes. */
  partida(p: FilaPartida, participantes: FilaParticipante[]): PartidaGuardadaDto {
    const { id: partidaId, fecha, guion, edicion, ganador, dias } = p;
    const suyos = participantes.filter((f) => f.partidaId === partidaId).map((f) => this.participante(f));
    return { partidaId, fecha, guion, edicion, ganador, dias, causas: this.lista(p.causas), participantes: suyos, ...this.historia(p) };
  }

  /** Lo que se guarda para el historial: null en las partidas de antes de guardarlo. */
  private historia(p: FilaPartida) {
    return {
      mesa: this.jsonLista<AsientoPartida>(p.mesa),
      narradoresNombres: this.jsonLista<string>(p.narradoresNombres),
      npcs: this.jsonLista<string>(p.npcs),
      votaciones: this.jsonLista<RegistroVotacion>(p.votaciones),
      diario: this.jsonLista<EntradaDiario>(p.diario),
    };
  }

  private leidos(f: Crudos): Pick<ParticipacionPartidaDto, Leidos> {
    return { roles: this.lista(f.roles), causas: this.lista(f.causas), gano: this.booleano(f.gano), vivo: this.booleano(f.vivo) };
  }

  /** Una lista de textos en JSON (si está rota o no es una lista, vacía). */
  private lista(texto: string | null): string[] {
    return (this.jsonLista<unknown>(texto ?? '[]') ?? []).filter((x): x is string => typeof x === 'string');
  }

  private booleano(n: number | null): boolean | null {
    return n === null ? null : n === 1;
  }

  /** Una lista en JSON, o null si no la hay o no se puede leer. */
  private jsonLista<T>(texto: string | null): T[] | null {
    if (texto === null || texto === undefined) return null;
    try {
      const v = JSON.parse(texto);
      return Array.isArray(v) ? (v as T[]) : null;
    } catch {
      return null;
    }
  }
}
