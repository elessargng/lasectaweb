import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import { desconocidos, jugadoresDelGuion, noSabeNarrar } from '../../models/narradorVirtual/guionNarrable';
import { opcionesNarradorVirtual } from '../../models/narradorVirtual/NarradorVirtual';
import { GUION_DE_LA_SALA, type GuionNarrable } from '../../models/narradorVirtual/narradores';
import type { AccionJugador } from '../../models/narradorVirtual/etapas/Etapa';
import { DECLARACIONES_DIA } from '../../models/personajes';
import { PERMISOS, USO_DE_TURNO, usoDeDeclarar } from '../../models/sala/usos/narradorVirtual';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { MotorNarradorVirtual } from './MotorNarradorVirtual';
import type { ServicioGuiones } from './puertos';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';

/** Un guion que quizá sepa narrar: el de la sala o un predeterminado (null: no se ha podido cargar). */
type Candidato = { id: string; nombre: string; guion: GuionResueltoDto | null };

/**
 * Los casos de uso del narrador virtual de la sala: añadirlo, quitarlo y lo que le
 * piden los jugadores de día. Quién puede hacer qué, y se lo pide al narrador
 * virtual de su sala (MotorNarradorVirtual), que es quien lleva la partida.
 */
export class NarradorVirtualService {
  private readonly usos: UsosSala<string>;
  private readonly juego: SalaDeJuego;
  private readonly motor: MotorNarradorVirtual;
  /** Los guiones predeterminados, para elegir uno que sepa narrar. */
  private readonly guiones: Pick<ServicioGuiones, 'predeterminados' | 'guionPredeterminado'>;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.juego = sala.juego;
    this.motor = sala.narrador;
    this.guiones = sala.deps.guiones;
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Las declaraciones del día que se pueden hacer (sus ids: ver models/personajes). */
  declaraciones(): string[] {
    return DECLARACIONES_DIA.map((d) => d.id);
  }

  /**
   * Los guiones que puede llevar (quien puede añadirlo): los predeterminados y el de
   * la sala (GUION_DE_LA_SALA), si conoce todos sus personajes, con cuántos jugadores
   * se llena su bolsa (ver guionNarrable).
   */
  async guionesNarrables(yoId: string): Promise<{ ok: true; valor: GuionNarrable[] } | { ok: false; error: string }> {
    return this.usos.consultar(yoId, 'narradorVirtual:anadir', async () => (await this.candidatos()).flatMap((c) => this.narrable(c)));
  }

  /** El guion de la sala, si tiene, y los predeterminados. */
  private async candidatos(): Promise<Candidato[]> {
    const deLaSala = this.juego.partida.guion.actual();
    const cargar = (id: string) => this.guiones.guionPredeterminado(id).catch(() => null);
    const predeterminados = this.guiones.predeterminados().map(async ({ id, nombre }) => ({ id, nombre, guion: await cargar(id) }));
    return [...(deLaSala ? [{ id: GUION_DE_LA_SALA, nombre: deLaSala.nombre, guion: deLaSala }] : []), ...(await Promise.all(predeterminados))];
  }

  /** Ese guion con los jugadores con los que sabe narrarlo; ninguno si no lo conoce entero. */
  private narrable({ id, nombre, guion }: Candidato): GuionNarrable[] {
    if (!guion || desconocidos(guion.personajes).length > 0) return [];
    const jugadores = jugadoresDelGuion(guion.personajes);
    return jugadores.length > 0 ? [{ id, nombre, jugadores }] : [];
  }

  /**
   * En lugar de hacerse narrador, añade un narrador virtual que lleva la partida
   * solo: el narrador, el guion (un predeterminado o el de la sala, que sepa
   * narrar con esos jugadores: ver guionNarrable) y los jugadores (ver opcionesNarradorVirtual).
   */
  async anadir(yoId: string, pedido: { narrador: string; guion: string; jugadores: number }): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'narradorVirtual:anadir', async () => {
      const opciones = opcionesNarradorVirtual(pedido);
      if ('error' in opciones) return opciones.error;
      const guion = await this.guionPedido(opciones.guion);
      if (typeof guion === 'string') return guion;
      return noSabeNarrar(guion, opciones.jugadores) ?? this.motor.empezar(yoId, opciones);
    });
  }

  /** El guion que se pide: el de la sala o un predeterminado; o el error. */
  private async guionPedido(id: string): Promise<GuionResueltoDto | string> {
    if (id === GUION_DE_LA_SALA) return this.juego.partida.guion.actual() ?? 'La sala aún no tiene guion.';
    if (!this.guiones.predeterminados().some((g) => g.id === id)) return 'Ese guion no existe.';
    return this.guiones.guionPredeterminado(id).catch(() => 'No se ha podido cargar ese guion.');
  }

  /** Quien lo añadió acaba ya su reloj: suena el gong y sigue la partida. */
  async terminarReloj(yoId: string): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'narradorVirtual:terminarReloj', () => this.motor.terminarReloj());
  }

  /** Quita el narrador virtual: solo quien lo añadió. */
  quitarPor(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'narradorVirtual:quitar', () => {
      this.motor.quitar();
      return null;
    });
  }

  /** Un jugador le pide algo en su turno del día (nominar: datos { jugadorId } del nominado). */
  async turno(yoId: string, accion: AccionJugador, datos?: unknown): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, USO_DE_TURNO[accion], () => this.motor.pedir(yoId, accion, datos));
  }

  /** Un jugador hace una declaración del día (ver models/personajes): lo que se le contesta, o el error. */
  async declarar(yoId: string, id: string, datos: unknown): Promise<ResultadoUso> {
    if (!DECLARACIONES_DIA.some((d) => d.id === id)) return { ok: false, error: 'Esa declaración no existe.' };
    return this.usos.hacerAsincrono(yoId, usoDeDeclarar(id), async () => {
      const r = await this.motor.declarar(yoId, id, datos);
      if ('error' in r) return r.error;
      return r.valor === undefined ? null : { valor: r.valor };
    });
  }
}
