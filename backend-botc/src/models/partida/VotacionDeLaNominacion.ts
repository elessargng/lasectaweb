import { AgujaVotacion, type PiezasAguja } from './AgujaVotacion';
import { SALA_CUENTA_ATRAS_MS } from './nominacion';

/** La votación de la nominación en curso: su cuenta atrás, si está en marcha y cómo se reinicia o se retoma. */
export class VotacionDeLaNominacion {
  private readonly aguja: AgujaVotacion;

  constructor(private readonly piezas: PiezasAguja) {
    this.aguja = new AgujaVotacion(piezas);
  }

  /** Arranca la cuenta atrás de la nominación en curso; al acabar, se vota. */
  iniciarCuentaAtras(ahora: number): void {
    const { estado, reloj } = this.piezas;
    if (!estado.enCurso) return;
    estado.enCurso.cuentaAtrasFin = ahora + SALA_CUENTA_ATRAS_MS;
    reloj.dentroDe(SALA_CUENTA_ATRAS_MS, () => this.aguja.empezar());
  }

  /** Tras volver a una instantánea: si estaba en la cuenta atrás o votando, sigue (la cuenta atrás, hasta su fin; la votación, desde la ficha en la que iba). */
  retomar(): void {
    const { estado, reloj } = this.piezas;
    const n = estado.enCurso;
    if (n?.votacion && !n.votacion.terminada) reloj.enLaSiguienteFicha(() => this.aguja.avanzar());
    else if (n && !n.votacion && n.cuentaAtrasFin !== null) reloj.dentroDe(Math.max(0, n.cuentaAtrasFin - Date.now()), () => this.aguja.empezar());
  }

  /** Si la nominación en curso está votando (o ha votado ya). */
  empezada(): boolean {
    return !!this.piezas.estado.vigente()?.votacion;
  }

  /** Si la cuenta atrás o la votación de la nominación en curso están en marcha (sin terminar). */
  enMarcha(): boolean {
    const n = this.piezas.estado.vigente();
    return !!n && (n.cuentaAtrasFin !== null || !!n.votacion) && !n.votacion?.terminada;
  }

  /**
   * En la votación en curso, los asientos que ya no tenían voto al empezar (null si
   * no se está votando): en la votación secreta, a los demás se les manda esto en
   * lugar de su voto gastado, para que no se sepa qué muertos votan.
   */
  gastadosAlVotar(): Set<string> | null {
    const n = this.piezas.estado.vigente();
    return n?.votacion && n.gastadosAlVotar ? new Set(n.gastadosAlVotar) : null;
  }

  /**
   * Para la cuenta atrás o la votación en marcha y deja la nominación como recién
   * abierta: los muertos recuperan el voto que hubieran gastado en ella, los votos
   * ya contados no cuentan para las estadísticas y se bajan todas las manos.
   */
  reiniciar(): void {
    const n = this.piezas.estado.vigente();
    if (!n || !this.enMarcha()) return;
    this.piezas.reloj.parar();
    if (n.votacion) this.devolverVotos(new Set(n.gastadosAlVotar ?? this.piezas.entorno.plaza().map((a) => a.id)));
    if (n.votacion) this.piezas.entorno.diario.anotar({ tipo: 'reinicioVotacion' });
    Object.assign(n, { cuentaAtrasFin: null, votacion: null, gastadosAlVotar: undefined });
    this.piezas.entorno.bajarManos();
  }

  /** Los muertos que tenían voto al empezar la votación (los que no estaban entre los `gastados`) lo recuperan. */
  private devolverVotos(gastados: Set<string>): void {
    const { entorno } = this.piezas;
    for (const a of entorno.plaza()) if (a.muerto && !gastados.has(a.id)) entorno.cambiarVoto(a.id, false);
  }
}
