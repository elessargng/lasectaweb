import type { JugadorDto } from '../../dto/JugadorDto';
import { identidadDe } from '../../models/partida/Grimorio';
import type { Partida } from '../../models/partida/Partida';
import type { Participante } from '../../models/sala/Participantes';
import { sinPersonaje, sinRecordatorios } from './dtosDeLaSala';
import type { LecturaSala } from './lecturaSala';

/** Cómo ve cada ficha de la plaza quien no ve el grimorio (un jugador o un visitante sin acceso). */
export class FichasVistas {
  /** Las fichas ya reveladas al final de la partida: todos ven su personaje. */
  private readonly reveladas: Set<string>;

  constructor(
    private readonly partida: Partida,
    private readonly lectura: Pick<LecturaSala, 'revelacion' | 'tor' | 'retenidas' | 'gastadosAlVotar'>,
  ) {
    this.reveladas = new Set(lectura.revelacion?.reveladas ?? []);
  }

  /**
   * Un jugador como lo ve quien no ve el grimorio. La muerte pendiente (de la noche,
   * por anunciar) es del grimorio: no la ve. En una votación secreta, mientras se vota,
   * el voto de los muertos ajenos se ve como estaba al empezar.
   */
  sinGrimorio(a: JugadorDto, yo: Participante, ocultarVotacion: boolean): JugadorDto {
    const suya = a.participanteId === yo.id;
    const gastados = ocultarVotacion && !suya ? this.lectura.gastadosAlVotar : null;
    return { ...this.ficha(a, suya), muertePendiente: false, ...(gastados && { votoGastado: gastados.has(a.id) }) };
  }

  private ficha(a: JugadorDto, suya: boolean): JugadorDto {
    if (this.reveladas.has(a.id)) return a;
    if (this.lectura.retenidas) return sinPersonaje(a);
    return suya ? this.comoLaVeSuJugador(a) : this.comoLaVenTodos(a);
  }

  /** El viajero que es de verdad un jugador (los viajeros son públicos), o null. */
  private viajeroDe(a: JugadorDto): string | null {
    const id = identidadDe(a);
    return id && this.partida.guion.personaje(id)?.tipo === 'traveller' ? id : null;
  }

  /**
   * Las fichas ajenas, como las ve quien no tiene el grimorio: sin personaje, salvo los
   * viajeros, que son públicos. Se ve quién es de verdad (un Alcalde con «Is The
   * Apprentice» se ve como Aprendiz); el alineamiento de un viajero, no.
   */
  private comoLaVenTodos(a: JugadorDto): JugadorDto {
    const viajero = this.viajeroDe(a);
    return viajero ? { ...sinPersonaje(a), personaje: viajero } : sinPersonaje(a);
  }

  /**
   * Su jugador ve el personaje y el alineamiento que se le entregaron al repartir la
   * bolsa (lo que el narrador cambie luego es del grimorio: no lo ve), sin recordatorios.
   * Si es un viajero de verdad, como ese viajero (quien es lo ve todo el mundo; su
   * alineamiento, como se le dijo, no el que el narrador le ponga en el grimorio).
   * Con Tor, no sabe quién es hasta que muere: la ve como los demás; muerto, ve quién
   * es de verdad (un Borracho con ficha de aldeano: Borracho).
   */
  private comoLaVeSuJugador(a: JugadorDto): JugadorDto {
    if (this.lectura.tor) return a.muerto ? { ...sinRecordatorios(a), personaje: identidadDe(a) } : this.comoLaVenTodos(a);
    const viajero = this.viajeroDe(a);
    const entregada = this.partida.entregas.fichaEntregada(a.id);
    return { ...sinRecordatorios(a), ...(viajero ? { personaje: viajero, alineamiento: entregada.alineamiento } : entregada) };
  }
}
