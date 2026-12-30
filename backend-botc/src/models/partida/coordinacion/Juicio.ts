import type { RegistroAlNominar } from '../../personajes/ReglaPersonaje';
import type { Sala } from '../../sala/Sala';
import type { Partida } from '../Partida';
import type { Ejecucion } from './Ejecuciones';

type Piezas = Pick<Partida, 'plaza' | 'nominaciones' | 'grimorio' | 'bolsa' | 'reglas' | 'recordatoriosPorTexto' | 'ejecuciones'>;

/** Lo que deja nominar: un error, la pregunta que falta por contestar, la ejecución al momento, o nada. */
type AlNominar = { error: string } | { pregunta: 'comoAldeano' } | Ejecucion | null;

/** El juicio del día: nominar, dar la palabra y poner la calavera. */
export class Juicio {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /**
   * Abre la nominación. Lo que pase al nominar lo dicen las reglas (ver
   * ReglaPersonaje.alNominar): con la Virgen, su recordatorio y, si toca, la
   * ejecución al momento de quien nomina (se cierra la nominación). Si depende de
   * cómo registra quien nomina (el Espía) y `registro` no lo dice, no se nomina:
   * se devuelve la pregunta, para volver a nominar con la respuesta (y nadie ve
   * nada hasta entonces). Devuelve la ejecución (ver Ejecuciones.ejecutar) o null;
   * si algún asiento ya no está, el error.
   */
  nominar(desde: string, hasta: string, registro: RegistroAlNominar = {}): AlNominar {
    const efectos = this.efectos(desde, hasta, registro);
    if (efectos && !('recordatorios' in efectos)) return efectos;
    this.p.nominaciones.nominar(desde, hasta);
    if (!efectos) return null;
    for (const r of efectos.recordatorios) this.p.recordatoriosPorTexto.poner(hasta, r.personaje, r.texto);
    if (!efectos.ejecutaAlNominador) return null;
    this.p.nominaciones.cerrarNominacion();
    return this.p.ejecuciones.ejecutar(desde);
  }

  /** En la nominación, da la palabra a un participante (los demás jugadores callan) o, con null, a todos. Devuelve el error, si lo hay. */
  darPalabra(participanteId: string | null): string | null {
    if (participanteId !== null && !this.sala.participantes.buscar(participanteId)) return 'Esa persona ya no está en la sala.';
    return this.p.nominaciones.darPalabra(participanteId);
  }

  /**
   * Pone o quita la calavera a la ficha de un asiento (solo una puede llevarla) y,
   * si `cerrarNominacion`, cierra la nominación. Si se marca al nominado de una
   * nominación ya votada, se guardan sus votos (el narrador los ve, para saber si
   * otra votación empata). Devuelve el error, si lo hay.
   */
  marcar(jugadorId: string, marcado: boolean, cerrarNominacion: boolean): string | null {
    if (!this.sala.plaza.jugador(jugadorId)) return 'Ese asiento ya no existe.';
    const n = this.p.nominaciones.nominacion();
    const votos = n?.votacion?.terminada && n.hasta === jugadorId ? n.votacion.votos : null;
    this.p.grimorio.marca.marcar(jugadorId, marcado, votos);
    if (cerrarNominacion) this.p.nominaciones.cerrarNominacion();
    return null;
  }

  /** Quita la calavera a quien la lleve y, como marcar, cierra la nominación. */
  desmarcar(): void {
    this.p.grimorio.marca.desmarcar();
    this.p.nominaciones.cerrarNominacion();
  }

  /** Lo que las reglas dicen que pasa al nominar (pedir la expulsión de un viajero no es nominar), o el error. */
  private efectos(desde: string, hasta: string, registro: RegistroAlNominar) {
    const plaza = this.p.plaza();
    const nominador = plaza.find((a) => a.id === desde);
    const nominado = plaza.find((a) => a.id === hasta);
    if (!nominador || !nominado) return { error: 'Ese asiento ya no existe.' };
    return this.p.bolsa.reparto.llevaViajero(nominado) ? null : this.p.reglas.ejecuciones.alNominar(nominador, nominado, registro);
  }
}
