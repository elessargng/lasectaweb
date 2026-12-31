import type { Participante } from '../sala/Participantes';
import type { EstadoNominaciones } from './EstadoNominaciones';
import type { Jugador } from './Jugador';
import type { EntornoVotacion, NominacionInterna, Votacion } from './nominacion';
import type { RelojNominacion } from './RelojNominacion';

/** Lo que mueve la aguja: lo que necesita de la sala, la nominación y el reloj. */
export interface PiezasAguja {
  entorno: EntornoVotacion;
  estado: EstadoNominaciones;
  reloj: RelojNominacion;
}

/** El orden en que vota cada uno: del jugador siguiente al nominado (en el sentido de las agujas del reloj) hasta él. */
function ordenDeVoto(plaza: readonly Jugador[], nominado: string): string[] {
  const i = plaza.findIndex((a) => a.id === nominado);
  return plaza.map((_, k) => plaza[(i + 1 + k) % plaza.length].id);
}

/** La aguja del nominado: recorre las fichas contando los votos, una cada poco, hasta volver a él. */
export class AgujaVotacion {
  private readonly entorno: EntornoVotacion;

  constructor(private readonly piezas: PiezasAguja) {
    this.entorno = piezas.entorno;
  }

  /** Acaba la cuenta atrás: empieza la votación. La aguja va al asiento siguiente al nominado y sigue hasta él. */
  empezar(): void {
    const n = this.piezas.estado.vigente();
    if (!n) return;
    const plaza = this.entorno.plaza();
    n.votacion = { orden: ordenDeVoto(plaza, n.hasta), paso: 0, resultados: {}, votos: 0, terminada: false };
    n.gastadosAlVotar = plaza.filter((a) => a.votoGastado).map((a) => a.id);
    this.entorno.alCambiarSola();
    this.piezas.reloj.enLaSiguienteFicha(() => this.avanzar());
  }

  /** La aguja llega a la siguiente ficha y cuenta su voto; tras la última, la votación termina. */
  avanzar(): void {
    const votando = this.piezas.estado.votando();
    if (!votando) return;
    const { n, v } = votando;
    const jugadorId = v.orden[v.paso++];
    v.resultados[jugadorId] = this.contar(n, v, jugadorId) ? v.votos : null;
    if (v.paso >= v.orden.length) this.terminar(n, v);
    else this.piezas.reloj.enLaSiguienteFicha(() => this.avanzar());
    this.entorno.alCambiarSola();
  }

  /**
   * La ficha vota si quien se sienta ahí tiene la mano levantada (y entonces se le
   * baja). Un muerto solo vota si le queda el voto, y al votar lo gasta. En una
   * expulsión cada mano vale 1. Devuelve si ha votado.
   */
  private contar(n: NominacionInterna, v: Votacion, jugadorId: string): boolean {
    const jugador = this.entorno.plaza().find((a) => a.id === jugadorId);
    const ocupante = jugador?.participanteId ? this.entorno.buscar(jugador.participanteId) : undefined;
    if (!jugador || !ocupante || !this.vota(ocupante)) return false;
    const valor = n.expulsion ? 1 : this.entorno.valorDelVoto(jugador, ocupante);
    v.votos += valor;
    if (valor !== 1) v.valores = { ...v.valores, [jugadorId]: valor };
    this.votado(n, jugador, ocupante, valor);
    return true;
  }

  private vota(ocupante: Participante): boolean {
    return ocupante.rol === 'jugador' && ocupante.manoLevantada && !this.entorno.sinVoto(ocupante.id);
  }

  /**
   * Voto contado: se apunta, la mano baja sola y el muerto gasta su voto. Salvo la
   * Banshee con su habilidad y los muertos con el Voudon vivo, que votan sin gastarlo;
   * en una expulsión no lo gasta nadie.
   */
  private votado(n: NominacionInterna, jugador: Jugador, ocupante: Participante, valor: number): void {
    const conservaVoto = n.expulsion || this.entorno.votaSinGastar(jugador);
    this.entorno.diario.anotar({ tipo: 'voto', asiento: this.entorno.diario.asiento(jugador.id), valor });
    Object.assign(ocupante, { manoLevantada: false, dosManos: false });
    if (jugador.muerto && !conservaVoto) this.entorno.cambiarVoto(jugador.id, true);
  }

  /**
   * La aguja ha vuelto al nominado. Una expulsión no cuenta para las nominaciones: si
   * sale, el viajero muere ya. Una nominación que llega a los necesarios deja el récord
   * que la siguiente tendrá que superar (aunque empate y nadie se quede con la calavera).
   */
  private terminar(n: NominacionInterna, v: Votacion): void {
    const { estado, reloj } = this.piezas;
    v.terminada = true;
    reloj.parar();
    n.porDefectoAlTerminar = estado.votosPorDefecto(n.expulsion);
    const sale = v.votos >= (n.votosElegidos ?? n.porDefectoAlTerminar);
    if (sale && n.expulsion) this.entorno.alExpulsar(n.hasta);
    if (sale && !n.expulsion) estado.maximoDelDia = Math.max(estado.maximoDelDia ?? 0, v.votos);
    this.entorno.diario.anotar({ tipo: 'votacion', votos: v.votos });
  }
}
