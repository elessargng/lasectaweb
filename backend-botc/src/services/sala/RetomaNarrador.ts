import { Nominaciones, Privados, PuestaEnComun } from '../../models/narradorVirtual/etapas/Dia';
import { EsperandoJugadores } from '../../models/narradorVirtual/etapas/EsperandoJugadores';
import type { Etapa } from '../../models/narradorVirtual/etapas/Etapa';
import { Noche } from '../../models/narradorVirtual/etapas/Noche';
import { Violinista } from '../../models/narradorVirtual/etapas/Violinista';
import { NARRADORES_VIRTUALES, type EtapaNarradorVirtual, type IdNarradorVirtual } from '../../models/narradorVirtual/narradores';
import type { NarradorVirtualGuardado } from '../../models/narradorVirtual/NarradorVirtualGuardado';
import { ESPERA_ABANDONO_MS } from '../../models/sala/usos/narradorVirtual';
import type { EstrategiasNarrador } from './EstrategiasNarrador';
import type { EtapaEnCurso } from './EtapaEnCurso';
import type { PiezasMotor } from './piezasNarradorVirtual';

/**
 * La etapa con la que se retoma cada una (null: no hay que hacer nada): la noche,
 * sin repetir lo hecho (la noche guiada va en la partida); la parte del día, desde
 * el principio de su reloj. Revelando el grimorio, ya no hace nada (la revelación va en la partida).
 */
const ETAPA_RETOMADA: Record<EtapaNarradorVirtual, () => Etapa | null> = {
  esperandoJugadores: () => new EsperandoJugadores(),
  noche: () => new Noche(true),
  privados: () => new Privados(),
  puestaEnComun: () => new PuestaEnComun(),
  nominaciones: () => new Nominaciones(),
  violinista: () => new Violinista(),
  revelando: () => null,
};

/**
 * El narrador virtual, de un reinicio del servidor a otro: lo que se guarda de él y
 * cómo vuelve a llevar la partida (ya recuperada) donde la dejó. No sigue hasta que
 * vuelven los jugadores (ver reanudar), como mucho ESPERA_ABANDONO_MS: si no,
 * decidiría por ellos como si sus asientos estuvieran libres.
 */
export class RetomaNarrador {
  /** La cuenta de quien lo añadió, hasta que vuelve a entrar (ver alConectar). */
  private creadorPendiente: string | null = null;
  /** La etapa que sigue cuando vuelvan los jugadores (ver reanudar). */
  private pendiente: { etapa: Etapa | null } | null = null;

  constructor(
    private readonly piezas: PiezasMotor,
    private readonly enCurso: EtapaEnCurso,
    private readonly estrategias: EstrategiasNarrador,
  ) {}

  /** Lo que hace falta para retomarlo tras un reinicio (ver retomar), o null si no hay narrador virtual. */
  guardable(): NarradorVirtualGuardado | null {
    const { narrador, sala } = this.piezas.juego;
    const n = narrador.actual();
    if (!n) return null;
    const creador = sala.participantes.cuentaDe(n.creador) ?? this.creadorPendiente;
    return { id: n.id, creador, guion: n.guion, jugadores: n.jugadores, etapa: n.etapa, fuera: structuredClone(this.enCurso.fueraDeLaBolsa()) };
  }

  /**
   * Vuelve el narrador virtual que llevaba la partida y queda a la espera de los
   * jugadores. Quien lo añadió vuelve a poder quitarlo al entrar con su cuenta (ver alConectar).
   */
  async retomar(guardado: NarradorVirtualGuardado): Promise<void> {
    const { id, estrategia } = await this.estrategias.retomada(guardado);
    this.anadir(id, guardado);
    this.enCurso.preparar(estrategia, guardado.fuera);
    this.creadorPendiente = guardado.creador;
    this.pendiente = { etapa: ETAPA_RETOMADA[guardado.etapa]() };
    this.piezas.temporizador.programar(ESPERA_ABANDONO_MS, () => void this.reanudar());
  }

  /** Lo sienta otra vez a narrar, en la etapa en que estaba. */
  private anadir(id: IdNarradorVirtual, { guion, jugadores, etapa }: NarradorVirtualGuardado): void {
    const { narrador } = this.piezas.juego;
    const datos = NARRADORES_VIRTUALES.find((n) => n.id === id)!;
    narrador.anadir({ id, creador: '', guion, jugadores }, datos.nombre, datos.avatar);
    narrador.actualizar({ etapa });
  }

  /** Sigue con su etapa: han vuelto los jugadores (o se ha acabado la espera). */
  async reanudar(): Promise<void> {
    const pendiente = this.pendiente;
    this.pendiente = null;
    if (pendiente?.etapa && this.piezas.juego.narrador.actual()) await this.enCurso.pasarA(pendiente.etapa);
  }

  /** Alguien entra con su cuenta: si es quien añadió al narrador virtual (antes de un reinicio), vuelve a serlo. */
  alConectar(participanteId: string, cuenta: string | null): void {
    if (!cuenta || cuenta !== this.creadorPendiente) return;
    this.creadorPendiente = null;
    this.piezas.juego.narrador.cambiarCreador(participanteId);
  }

  /** Si aún espera a que vuelvan los jugadores. */
  esperando(): boolean {
    return this.pendiente !== null;
  }

  /** Se va el narrador virtual: ya no espera a nadie. */
  olvidar(): void {
    this.pendiente = null;
  }
}
