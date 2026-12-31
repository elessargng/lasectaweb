import type { AccionJugador } from '../../models/narradorVirtual/etapas/Etapa';
import type { OpcionesNarradorVirtual } from '../../models/narradorVirtual/NarradorVirtual';
import type { NarradorVirtualGuardado } from '../../models/narradorVirtual/NarradorVirtualGuardado';
import { DeclaracionesNarrador } from './DeclaracionesNarrador';
import { EstrategiasNarrador } from './EstrategiasNarrador';
import { EtapaEnCurso } from './EtapaEnCurso';
import { LlegadaNarrador } from './LlegadaNarrador';
import type { PiezasMotor } from './piezasNarradorVirtual';
import { RetomaNarrador } from './RetomaNarrador';
import { VigilanciaNarrador } from './VigilanciaNarrador';

/**
 * El narrador virtual de una sala (clase común a sus servicios: lo crea
 * SalaCompartida y se lo piden NarradorVirtualService y el guardado): llega, lleva
 * la partida pasando por sus etapas (EtapaEnCurso) y se va. Actúa como un narrador
 * más: todo lo que hace va por los casos de uso de la sala (`Narrador`), con sus
 * mismas reglas y permisos. Cada parte, en su clase: con qué decide
 * (EstrategiasNarrador), cómo llega (LlegadaNarrador), cómo atiende a la sala (VigilanciaNarrador), las
 * declaraciones del día (DeclaracionesNarrador) y cómo vuelve tras un reinicio (RetomaNarrador).
 */
export class MotorNarradorVirtual {
  private readonly enCurso: EtapaEnCurso;
  private readonly estrategias: EstrategiasNarrador;
  private readonly retoma: RetomaNarrador;
  private readonly vigilancia: VigilanciaNarrador;
  private readonly declaraciones: DeclaracionesNarrador;
  private readonly llegada: LlegadaNarrador;

  constructor(private readonly piezas: PiezasMotor) {
    const enCurso = (this.enCurso = new EtapaEnCurso(piezas));
    this.estrategias = new EstrategiasNarrador(piezas, enCurso);
    this.retoma = new RetomaNarrador(piezas, enCurso, this.estrategias);
    this.vigilancia = new VigilanciaNarrador(piezas, enCurso, { enEspera: () => this.retoma.esperando(), quitar: () => this.quitar() });
    this.declaraciones = new DeclaracionesNarrador(piezas, enCurso);
    this.llegada = new LlegadaNarrador(piezas, enCurso, { estrategias: this.estrategias, quitar: () => this.quitar() });
    enCurso.alPasar = () => this.vigilancia.alCambiarSala();
  }

  /** Lo añade (preparando la partida) en nombre de `creador`. Devuelve el error, si lo hay. */
  empezar(creador: string, opciones: OpcionesNarradorVirtual): Promise<string | null> {
    return this.llegada.empezar(creador, opciones);
  }

  quitar(): void {
    this.vigilancia.soltar();
    this.retoma.olvidar();
    this.enCurso.soltar();
    this.piezas.juego.narrador.quitar();
  }

  /** Quien lo añadió acaba ya su reloj (ver Etapa.terminarReloj): suena el gong y sigue la partida. O el error. */
  async terminarReloj(): Promise<string | null> {
    const etapa = this.enCurso.actual();
    return etapa?.terminarReloj ? etapa.terminarReloj(this.enCurso.contexto()) : 'Ahora no hay ningún reloj que terminar.';
  }

  /** Un jugador le pide algo en su turno del día: la etapa en curso dice si puede. Devuelve el error, si lo hay. */
  async pedir(jugador: string, accion: AccionJugador, datos: unknown): Promise<string | null> {
    const etapa = this.enCurso.actual();
    if (!etapa || !this.piezas.juego.narrador.actual()) return 'La sala no tiene narrador virtual.';
    return etapa.alPedir ? etapa.alPedir(this.enCurso.contexto(), jugador, accion, datos) : 'Ahora no es el momento.';
  }

  /** Un jugador hace una declaración del día (ver models/personajes): lo que se le contesta, o el error. */
  declarar(jugador: string, id: string, datos: unknown): Promise<{ error: string } | { valor?: string }> {
    return this.declaraciones.declarar(jugador, id, datos);
  }

  /** La sala ha cambiado: la etapa en curso mira si le toca algo. */
  alCambiarSala(): void {
    this.vigilancia.alCambiarSala();
  }

  /** Lo que hace falta para retomarlo tras un reinicio, o null si no hay narrador virtual. */
  guardable(): NarradorVirtualGuardado | null {
    return this.retoma.guardable();
  }

  /** Tras un reinicio, vuelve el narrador virtual que llevaba la partida (ya recuperada) y retoma su etapa (ver RetomaNarrador). */
  retomar(guardado: NarradorVirtualGuardado): Promise<void> {
    return this.retoma.retomar(guardado);
  }

  /** Retomado tras un reinicio, sigue con su etapa: han vuelto los jugadores. */
  reanudar(): Promise<void> {
    return this.retoma.reanudar();
  }

  /** Alguien entra con su cuenta: si es quien lo añadió (antes de un reinicio), vuelve a serlo. */
  alConectar(participanteId: string, cuenta: string | null): void {
    this.retoma.alConectar(participanteId, cuenta);
  }
}
