import type { Jugador } from '../Jugador';
import type { Partida } from '../Partida';
import type { EntornoPartida, FinPropuesto } from '../tiposPartida';

type Piezas = Pick<Partida, 'plaza' | 'cronista' | 'reglas' | 'recordatoriosPorTexto' | 'grimorio' | 'bolsa' | 'ciclo'>;

/** Lo que deja una ejecución: si ha anochecido y si la partida parece acabada. */
export interface Ejecucion {
  anochece: boolean;
  final: FinPropuesto | null;
}

/** Las ejecuciones del día y lo que viene después. */
export class Ejecuciones {
  constructor(
    private readonly p: Piezas,
    private readonly entorno: Pick<EntornoPartida, 'hayNarradorVirtual'>,
  ) {}

  /**
   * Ejecuta al de un asiento (el que lleva la calavera): muere como al matarlo,
   * salvo que no le llegue (ver Objetivo: el Marinero, el Bufón), y se le ponen los
   * recordatorios de los personajes que funcionan con las ejecuciones (ver Reglas).
   * Luego anochece, salvo si una regla lo impide (el Carnicero vivo: puede haber
   * otra ejecución) o si la partida parece acabada (`final`, ver finPropuesto):
   * entonces decide el narrador si se va a la noche o se revela el grimorio.
   * Devuelve si ha anochecido y el final, o null si el asiento no existe.
   */
  ejecutar(jugadorId: string): Ejecucion | null {
    const jugador = this.p.plaza().find((a) => a.id === jugadorId);
    if (!jugador) return null;
    this.p.cronista.anotar({ tipo: 'ejecucion', asiento: this.p.cronista.asiento(jugador.id) });
    for (const r of this.p.reglas.ejecuciones.recordatoriosAlEjecutar(jugador)) this.p.recordatoriosPorTexto.alEjecutar(jugador.id, r);
    this.matar(jugador);
    return this.trasEjecutar(jugador);
  }

  /**
   * El narrador ejecuta al que lleva la calavera (ver ejecutar; la Virgen, en
   * cambio, ejecuta a quien la nomina sin ella). Devuelve el error, o si quedan dos vivos.
   */
  conCalavera(jugadorId: string): { error: string } | { final: FinPropuesto | null } {
    const jugador = this.p.plaza().find((a) => a.id === jugadorId);
    if (!jugador) return { error: 'Ese asiento ya no existe.' };
    if (this.p.grimorio.marca.calavera()?.jugadorId !== jugador.id) return { error: 'Solo se ejecuta a quien lleva la calavera.' };
    const { final } = this.ejecutar(jugador.id) ?? { final: null };
    return { final };
  }

  /** Ninguna regla deja elegir al ejecutar: el primer desenlace, el que toca. */
  private matar(jugador: Jugador): void {
    const [{ a, gasta }] = this.p.reglas.objetivo(jugador).recibe({ origen: 'ejecucion', personaje: null, efecto: 'matar' });
    if (gasta) this.p.recordatoriosPorTexto.poner(gasta.asiento, gasta.personaje, gasta.texto);
    if (a) this.p.grimorio.vidas.cambiarVida(a.id, true, 'ejecucion');
  }

  /**
   * Los vivos que quedan: los asientos (también los libres, que cuentan como jugadores)
   * sin muerte, sin contar a los viajeros. Con narrador virtual, anochece él cuando
   * acaba de decirlo (o revela, si se acaba la partida).
   */
  private trasEjecutar(ejecutado: Jugador): Ejecucion {
    const vivos = this.p.plaza().filter((a) => !a.muerto && !a.muertePendiente && !this.p.bolsa.reparto.llevaViajero(a));
    const final = this.finPropuesto(vivos, ejecutado);
    const anochece = !final && !this.entorno.hayNarradorVirtual() && this.p.reglas.ejecuciones.anocheceTrasEjecutar();
    if (anochece) this.p.ciclo.irANoche();
    return { anochece, final };
  }

  /**
   * Tras ejecutar, si la partida parece acabada según el grimorio, el narrador
   * decide: quién gana si lo dice un personaje (el Santo ejecutado, ver
   * ReglaPersonaje.ganador) o el bueno si el demonio ha muerto y nadie lo hereda;
   * si no, «dosVivos» si quedan dos o menos. Con narrador virtual solo lo de los
   * dos vivos: el final lo comprueba él. Sin ningún demonio en el grimorio
   * (no se usan las fichas), tampoco se propone nada más.
   */
  private finPropuesto(vivos: readonly Jugador[], ejecutado: Jugador): FinPropuesto | null {
    const { reglas } = this.p;
    const dosVivos = vivos.length <= 2 ? 'dosVivos' : null;
    if (this.entorno.hayNarradorVirtual() || !this.p.plaza().some((a) => reglas.esDemonio(a))) return dosVivos;
    const hayDemonio = vivos.some((a) => reglas.esDemonio(a));
    const ganador = reglas.ganador({ vivos, ejecutado, sinEjecucion: false, hayDemonio });
    if (ganador) return ganador;
    return !hayDemonio && !reglas.heredarDemonio(vivos) ? 'bueno' : dosVivos;
  }
}
