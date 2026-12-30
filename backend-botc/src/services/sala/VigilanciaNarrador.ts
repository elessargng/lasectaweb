import type { Jugador } from '../../models/partida/Jugador';
import { esDemonio } from '../../models/narradorVirtual/final/comprobarFinal';
import { Revelando } from '../../models/narradorVirtual/etapas/Revelando';
import { Violinista } from '../../models/narradorVirtual/etapas/Violinista';
import { ESPERA_ABANDONO_MS } from '../../models/sala/usos/narradorVirtual';
import type { EtapaEnCurso } from './EtapaEnCurso';
import type { PiezasMotor } from './piezasNarradorVirtual';

/** Lo que la vigilancia pregunta y pide al narrador virtual. */
export interface AvisosVigilancia {
  /** Retomado tras un reinicio, aún espera a que vuelvan los jugadores: no se mira nada. */
  enEspera: () => boolean;
  /** Se ha quedado solo en la sala: se va. */
  quitar: () => void;
}

/**
 * El narrador virtual, atento a la sala: cada vez que cambia, la etapa en curso
 * mira si le toca algo; concede el grimorio a los visitantes que lo piden; y
 * espera un rato a quien deja su asiento en plena partida. Sin nadie en la sala, se va.
 */
export class VigilanciaNarrador {
  /** Revisando la sala ahora; `otraVez`: ha vuelto a cambiar mientras tanto. */
  private revisando = false;
  private otraVez = false;
  /** Los asientos que se han quedado libres en plena partida, con cómo dejar de esperar a que se ocupen. */
  private readonly vacios = new Map<string, () => void>();

  constructor(
    private readonly piezas: PiezasMotor,
    private readonly enCurso: EtapaEnCurso,
    private readonly avisos: AvisosVigilancia,
  ) {}

  /** La sala ha cambiado. No se mete en medio de otra revisión: si cambia mientras revisa, vuelve a mirar al acabar. */
  alCambiarSala(): void {
    if (!this.piezas.juego.narrador.actual()) return;
    if (this.revisando) this.otraVez = true;
    else this.piezas.temporizador.programar(0, () => void this.revisar());
  }

  /** Se va el narrador virtual: ya no espera a que se ocupe ningún asiento. */
  soltar(): void {
    for (const cancelar of this.vacios.values()) cancelar();
    this.vacios.clear();
  }

  private async revisar(): Promise<void> {
    if (this.revisando) return;
    this.revisando = true;
    try {
      do this.otraVez = false;
      while ((await this.mirar()) && this.otraVez);
    } finally {
      this.revisando = false;
    }
  }

  /** Una mirada a la sala. Devuelve si sigue habiendo algo que mirar (hay narrador virtual, no espera a nadie y no está solo). */
  private async mirar(): Promise<boolean> {
    const { sala, narrador } = this.piezas.juego;
    if (!narrador.actual() || this.avisos.enEspera()) return false;
    const solo = !sala.participantes.participantes().some((p) => p.persona.tipo !== 'virtual');
    if (solo) return this.irse();
    this.vigilarAsientos();
    await this.concederGrimorios();
    await this.enCurso.actual()?.alCambiar?.(this.enCurso.contexto());
    return true;
  }

  /** Sin nadie en la sala (solo él), se va: ya no hay nada que mirar. */
  private irse(): false {
    this.avisos.quitar();
    return false;
  }

  /** A los visitantes que piden ver el grimorio, se lo concede (como haría un narrador). */
  private async concederGrimorios(): Promise<void> {
    const { sala, partida, narrador } = this.piezas.juego;
    const virtual = narrador.actual();
    const piden = sala.participantes.participantes().filter((p) => p.rol === 'visitante' && partida.acceso.de(p.id) === 'solicitado');
    for (const p of virtual ? piden : []) await this.piezas.plazaDe(virtual!.participante).accesoGrimorio(p.id, true);
  }

  /**
   * En plena partida, un asiento que se queda libre (su jugador se ha ido): se
   * espera un rato a que alguien lo ocupe (ver abandonado).
   */
  private vigilarAsientos(): void {
    const enPartida = this.enCurso.enPartida();
    const jugadores = this.piezas.juego.partida.plaza();
    for (const [id, cancelar] of this.vacios) {
      if (enPartida && jugadores.find((a) => a.id === id)?.participanteId === null) continue;
      cancelar();
      this.vacios.delete(id);
    }
    for (const a of enPartida ? jugadores : []) if (!a.participanteId && !this.vacios.has(a.id)) this.esperar(a.id);
  }

  private esperar(jugadorId: string): void {
    const seAcabo = () => {
      this.vacios.delete(jugadorId);
      void this.abandonado(jugadorId);
    };
    this.vacios.set(jugadorId, this.piezas.temporizador.programar(ESPERA_ABANDONO_MS, seAcabo));
  }

  /** Nadie ha ocupado el asiento: se acaba con el Violinista o, si quien se fue era el demonio, gana el bando bueno. */
  private async abandonado(jugadorId: string): Promise<void> {
    const jugador = this.piezas.juego.partida.plaza().find((a) => a.id === jugadorId);
    if (!jugador || jugador.participanteId || !this.enCurso.enPartida()) return;
    await this.enCurso.pasarA(this.finalSin(jugador));
  }

  private finalSin(jugador: Jugador): Revelando | Violinista {
    return esDemonio(this.piezas.juego, jugador) && !jugador.muerto ? new Revelando('bueno') : new Violinista();
  }
}
