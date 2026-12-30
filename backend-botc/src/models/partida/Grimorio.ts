import { CalaveraGrimorio, type Calavera } from './CalaveraGrimorio';
import type { EntornoGrimorio } from './entornoGrimorio';
import { FichasGrimorio } from './FichasGrimorio';
import type { EstadoJugador, Jugador } from './Jugador';
import { NotasGrimorio } from './NotasGrimorio';
import { RecordatoriosGrimorio } from './RecordatoriosGrimorio';
import { VidasGrimorio } from './VidasGrimorio';

export { esRecordatorioDeIdentidad, identidadDe, MAX_RECORDATORIOS, TIPOS_EN_FICHA } from './entornoGrimorio';
export type { EntornoGrimorio };

/**
 * El grimorio: lo que el narrador (o las reglas) hacen con los jugadores de la
 * plaza (darles personaje, recordatorios, matarlos…), la nota del narrador sobre
 * cada uno y la calavera.
 * Cada cosa va en su pieza: fichas, recordatorios, vidas, notas y marca (la calavera).
 * No comprueba permisos. Lo que pone el narrador a mano (elegirPersonaje,
 * elegirRecordatorio, escribirRecordatorio) se comprueba contra el guion; lo
 * demás (lo que hacen las reglas), no.
 */
export class Grimorio {
  /** El personaje y el alineamiento de cada ficha. */
  readonly fichas: FichasGrimorio;
  readonly recordatorios: RecordatoriosGrimorio;
  /** Quién vive y quién muere, y el voto de los muertos. */
  readonly vidas: VidasGrimorio;
  /** La nota del narrador sobre cada jugador. */
  readonly notas: NotasGrimorio;
  /** La calavera. */
  readonly marca: CalaveraGrimorio;

  constructor(private readonly entorno: EntornoGrimorio) {
    this.fichas = new FichasGrimorio(entorno);
    this.recordatorios = new RecordatoriosGrimorio(entorno);
    this.notas = new NotasGrimorio(entorno);
    this.marca = new CalaveraGrimorio(entorno);
    this.vidas = new VidasGrimorio(entorno, this.marca);
  }

  /** Se ha quitado un asiento: la nota de su jugador y su calavera, con él. */
  olvidar(jugador: Jugador): void {
    this.notas.olvidar(jugador.id);
    this.marca.quitarA(jugador);
  }

  /** Otra partida: todos los jugadores como al principio, sin notas ni calavera. */
  limpiar(): void {
    for (const jugador of this.entorno.jugadores()) jugador.nuevaPartida();
    this.notas.cargar();
    this.marca.desmarcar();
  }

  /** Cómo está ahora (una copia): lo de cada jugador por su id, las notas y la calavera. */
  instantanea(): InstantaneaGrimorio {
    const jugadores = this.entorno.jugadores().map((j): [string, EstadoJugador] => [j.id, j.estado()]);
    return { jugadores, notas: this.notas.pares(), calavera: this.marca.calavera() };
  }

  /**
   * Vuelve a como estaba. Cada jugador, por su id, sin cambiar quién lo juega ni
   * dónde se sienta; el que no estaba entonces (un asiento añadido después), como
   * al principio de la partida.
   */
  restaurar(instantanea: InstantaneaGrimorio): void {
    const estados = new Map(instantanea.jugadores);
    for (const jugador of this.entorno.jugadores()) {
      const estado = estados.get(jugador.id);
      if (estado) jugador.restaurar(estado);
      else jugador.nuevaPartida();
    }
    this.notas.cargar(instantanea.notas);
    this.marca.cargar(instantanea.calavera);
  }
}

/** El grimorio en un momento (ver Grimorio.instantanea). */
export interface InstantaneaGrimorio {
  jugadores: [string, EstadoJugador][];
  notas: [string, string][];
  calavera: Calavera | null;
}
