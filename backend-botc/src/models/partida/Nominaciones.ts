import { EstadoNominaciones } from './EstadoNominaciones';
import type { EntornoVotacion, InstantaneaNominaciones, Nominacion } from './nominacion';
import { RelojNominacion } from './RelojNominacion';
import { VotacionDeLaNominacion } from './VotacionDeLaNominacion';

export { SALA_CUENTA_ATRAS_MS } from './nominacion';
export type { EntornoVotacion, InstantaneaNominaciones, Nominacion, Votacion } from './nominacion';

/**
 * Las nominaciones del día y sus votaciones: la cuenta atrás, la aguja que
 * recorre las fichas y el récord del día (lo que tiene que superar la siguiente).
 * Cada nominación, voto y votación se apunta en el diario de la partida: el
 * registro de votaciones sale de ahí (ver proyecciones/votaciones). No comprueba permisos.
 */
export class Nominaciones {
  private readonly estado: EstadoNominaciones;
  private readonly reloj: RelojNominacion;
  /** La votación de la nominación en curso: su cuenta atrás y la aguja que recorre las fichas. */
  readonly votacion: VotacionDeLaNominacion;

  constructor(private readonly entorno: EntornoVotacion) {
    this.estado = new EstadoNominaciones(entorno);
    this.reloj = new RelojNominacion(entorno);
    this.votacion = new VotacionDeLaNominacion({ entorno, estado: this.estado, reloj: this.reloj });
  }

  /** El récord de votos del día (ver EstadoNominaciones.maximoDelDia), para que la máquina del tiempo lo devuelva. */
  recordDelDia(): number | null {
    return this.estado.maximoDelDia;
  }

  ponerRecordDelDia(votos: number | null): void {
    this.estado.maximoDelDia = votos;
  }

  /** Una copia de las nominaciones (la de ahora y el récord), para volver a ellas (ver restaurar). */
  instantanea(): InstantaneaNominaciones {
    return structuredClone({ enCurso: this.estado.enCurso, maximoDelDia: this.estado.maximoDelDia });
  }

  /** Vuelve a como estaban. Si la nominación estaba en la cuenta atrás o votando, sigue (ver VotacionDeLaNominacion.retomar). */
  restaurar(instantanea: InstantaneaNominaciones): void {
    this.reloj.parar();
    Object.assign(this.estado, structuredClone(instantanea));
    this.votacion.retomar();
  }

  /** Otra partida: sin nominación y sin récord. */
  olvidarTodo(): void {
    this.cerrarNominacion();
    this.estado.maximoDelDia = null;
  }

  /** Se quita un asiento: si nominaba o estaba nominado, la nominación se anula. */
  alQuitarAsiento(jugadorId: string): void {
    const n = this.estado.enCurso;
    if (n?.desde === jugadorId || n?.hasta === jugadorId) this.cerrarNominacion();
  }

  /** La nominación en curso (una copia), con los votos que hacen falta. */
  nominacion(): Nominacion | null {
    return this.estado.nominacion();
  }

  /**
   * Los votos que hacen falta en la nominación abierta: de 1 al número de asientos,
   * o null para volver a los de por defecto. Devuelve el error, si lo hay.
   */
  elegirVotosNecesarios(votos: number | null): string | null {
    const maximo = Math.max(1, this.entorno.plaza().length);
    if (votos !== null && (!Number.isInteger(votos) || votos < 1 || votos > maximo)) return `Los votos tienen que ser de 1 a ${maximo}.`;
    const n = this.estado.vigente();
    if (n) n.votosElegidos = votos;
    return null;
  }

  /**
   * Empieza una nominación (sustituye a la que hubiera) y la apunta en el
   * diario (si no se llega a votar, queda sin votos). Si el nominado
   * es un viajero, es una expulsión (ver Nominacion.expulsion). Baja todas
   * las manos que hubiera levantadas. No comprueba permisos.
   */
  nominar(desde: string, hasta: string): void {
    this.reloj.parar();
    const nominado = this.entorno.plaza().find((a) => a.id === hasta);
    const expulsion = !!nominado && this.entorno.llevaViajero(nominado);
    const { diario } = this.entorno;
    diario.anotar({ tipo: 'nominacion', asiento: diario.asiento(desde), objetivo: diario.asiento(hasta), expulsion });
    this.estado.enCurso = { desde, hasta, cuentaAtrasFin: null, votacion: null, expulsion, votosElegidos: null, palabra: null };
    this.entorno.bajarManos();
  }

  cerrarNominacion(): void {
    this.reloj.parar();
    this.estado.enCurso = null;
  }

  /** En la nominación en curso, quien tiene la palabra; null sin nominación o si hablan todos. */
  palabra(): string | null {
    return this.estado.vigente()?.palabra ?? null;
  }

  /** Da la palabra a uno (o, con null, a todos). Sin nominación, solo se puede devolver a todos. Devuelve el error, si lo hay. */
  darPalabra(participanteId: string | null): string | null {
    const n = this.estado.vigente();
    if (n) n.palabra = participanteId;
    return n || participanteId === null ? null : 'No hay ninguna nominación.';
  }

  /** La nominación en curso es la expulsión de un viajero: vota cualquiera (los muertos, sin gastar su voto). */
  esExpulsion(): boolean {
    return !!this.estado.vigente()?.expulsion;
  }
}
