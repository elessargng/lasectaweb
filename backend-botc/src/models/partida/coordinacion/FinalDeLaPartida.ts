import type { Sala } from '../../sala/Sala';
import type { Alineamiento } from '../alineamiento';
import { CAUSAS_DE_ESBIRRO, CAUSAS_FIN_PARTIDA } from '../causasFin';
import type { EntradaDiario } from '../diario';
import { identidadDe } from '../Grimorio';
import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'plaza' | 'guion' | 'nominaciones' | 'reloj' | 'senalamientos' | 'revelacion' | 'cronista' | 'npcs' | 'registro'>;

/** El final de la partida: se revela el grimorio y se apunta quién ha ganado y por qué. */
export class FinalDeLaPartida {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /**
   * Se ha revelado el grimorio: se acaba la partida, con lo que ha pasado en ella
   * (su diario, que acaba en «final») y su id. Quien la usa la guarda (las estadísticas).
   */
  alTerminar: (diario: EntradaDiario[], partida: string) => void = () => {};

  /**
   * Revela el grimorio, si lo que ha pasado cuadra: las causas (CAUSAS_FIN_PARTIDA)
   * son de personajes en juego (quien es de verdad cada uno) y las de esbirro (la
   * Doncel cazada) dicen qué asiento fue, uno que es esbirro de verdad. Si no, el
   * error. Ver empezar.
   */
  revelar(ganador: Alineamiento, causas: readonly string[], esbirros: Readonly<Record<string, string>>): string | null {
    const enJuego = new Set(this.p.plaza().map((a) => identidadDe(a)));
    if (causas.some((c) => !CAUSAS_FIN_PARTIDA.includes(c) || !enJuego.has(c))) return 'Hay un personaje que no está en juego.';
    const deEsbirro = causas.filter((c) => CAUSAS_DE_ESBIRRO.includes(c));
    if (deEsbirro.some((c) => !this.esEsbirro(esbirros[c]))) return 'Elige qué esbirro descubrió a la Doncel.';
    this.empezar(ganador, [...new Set(causas)], Object.fromEntries(deEsbirro.map((c) => [c, esbirros[c]])));
    return null;
  }

  /**
   * Empieza a revelar el grimorio: ha ganado ese bando (y lo que haya pasado, ver
   * CAUSAS_FIN_PARTIDA) y todas las fichas se dan la vuelta. Se acaba todo lo que
   * corre: la nominación (y su cuenta atrás o votación), el reloj y el señalamiento.
   */
  empezar(ganador: Alineamiento, causas: string[] = [], esbirros: Record<string, string> = {}): void {
    this.p.nominaciones.cerrarNominacion();
    this.p.reloj.quitarReloj();
    this.p.senalamientos.terminar();
    this.p.revelacion.empezar(ganador, causas);
    this.p.cronista.anotar({ tipo: 'final', ganador, causas: causas.map((id) => this.causa(id, esbirros[id])), ...this.quienesJugaban() });
    this.alTerminar(this.p.registro.hechos(), this.p.registro.partida());
  }

  private esEsbirro(jugadorId: string | undefined): boolean {
    const jugador = this.p.plaza().find((a) => a.id === jugadorId);
    const quien = jugador ? identidadDe(jugador) : null;
    return !!quien && this.p.guion.personaje(quien)?.tipo === 'minion';
  }

  /** Las causas de esbirro (la Doncel cazada), de la cuenta del esbirro que eligió el narrador. */
  private causa(id: string, asiento: string | undefined): { id: string; userId?: string | null } {
    return asiento ? { id, userId: this.p.cronista.cuentaDelAsiento(asiento) } : { id };
  }

  private quienesJugaban() {
    const guion = this.p.guion.actual();
    return {
      plaza: this.p.cronista.plaza(),
      narradores: this.sala.participantes.papeles.narradores().map((p) => ({ userId: this.p.cronista.cuentaDe(p.id), nombre: p.nombre })),
      npcs: this.p.npcs.npcs(),
      guion: guion?.nombre ?? null,
      edicion: guion?.edicion ?? null,
    };
  }
}
