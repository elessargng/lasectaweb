import { ColaDespertares } from './ColaDespertares';
import type { EleccionDespertar, EnvioDespertar } from './despertar';
import { EfectosGuiados } from './EfectosGuiados';
import { LlamadaGuiada } from './LlamadaGuiada';
import { QuienDespierta } from './QuienDespierta';
import type { EntornoDespertarGuiado, HabilidadNoche, InstantaneaGuiado } from './tiposGuiado';
import { TurnosGuiados } from './TurnosGuiados';

export { errorDeEleccion } from './tiposGuiado';
export type { EntornoDespertarGuiado, Envio, HabilidadNoche, InstantaneaGuiado, Turno } from './tiposGuiado';

/**
 * El despertar guiado: el narrador despierta a un personaje desde el orden de
 * noche y la sala hace lo que dice su habilidad (ver habilidades/). Si elige, se
 * le pide que elija solo lo que puede y, al contestar, se pone lo que toque y se
 * le responde; si recibe información, se le manda. Cuando algo no está claro
 * (droison, un Espía o una Reclusa, el Alcalde), lo revisa el narrador. Lo de cada
 * noche se olvida al anochecer otra vez. No comprueba permisos.
 *
 * Una cosa cada vez: a un jugador no se le manda un despertar mientras no haya
 * dicho «Entendido» al anterior (o el narrador no le haya contestado «Entendido» a
 * lo que eligió). Lo que llega mientras tanto espera en la cola de su asiento, en
 * orden, sea de la habilidad que sea (ver ColaDespertares).
 */
export class DespertarGuiado {
  private readonly turnos = new TurnosGuiados();
  private readonly cola: ColaDespertares;
  private readonly quien: QuienDespierta;
  private readonly efectos: EfectosGuiados;
  private readonly llamada: LlamadaGuiada;

  constructor(private readonly entorno: EntornoDespertarGuiado) {
    this.cola = new ColaDespertares(entorno);
    this.quien = new QuienDespierta(entorno);
    this.efectos = new EfectosGuiados({ entorno, turnos: this.turnos, cola: this.cola });
    this.llamada = new LlamadaGuiada({ entorno, turnos: this.turnos, quien: this.quien, efectos: this.efectos });
  }

  /** Cada fila del orden de noche con habilidad y ficha en la plaza: cómo está. Fuera de la noche, ninguna. */
  habilidadesNoche(): HabilidadNoche[] {
    return this.entorno.noche() ? this.quien.filas(this.entorno.habilidades().values(), this.turnos) : [];
  }

  /** Despierta a un personaje según su habilidad (ver LlamadaGuiada.despertar). Devuelve el error, si lo hay. */
  despertar(personaje: string): string | null {
    return this.llamada.despertar(personaje);
  }

  /** El narrador manda lo revisado (ver LlamadaGuiada.resolver). Devuelve el error, si lo hay. */
  resolver(personaje: string, envio: EnvioDespertar): string | null {
    return this.llamada.resolver(personaje, envio);
  }

  /** Lo último de un asiento ya está entendido: se le manda lo siguiente de su cola, si hay. */
  alEntender(jugadorId: string): void {
    this.cola.alEntender(jugadorId);
  }

  /** Lo que tiene que elegir el de un asiento (se le ha pedido y aún no ha contestado), o null. Mientras la petición espera en la cola, aún no se le ha pedido. */
  eleccionPendiente(jugadorId: string): EleccionDespertar | null {
    const turno = this.cola.esperaEleccion(jugadorId) ? undefined : this.turnos.esperando(jugadorId);
    return (turno && this.entorno.habilidades().get(turno.personaje)?.eleccion) ?? null;
  }

  /**
   * El de un asiento ha elegido (ya comprobado: ver eleccionPendiente): se hace lo que
   * diga su habilidad, que sabe con quién ha despertado esta noche (la Camarera). La
   * respuesta a lo que ha elegido es del mismo despertar: no espera en la cola.
   */
  alElegir(jugadorId: string, elegidos: string[]): void {
    const turno = this.turnos.esperando(jugadorId);
    const habilidad = turno && this.entorno.habilidades().get(turno.personaje);
    const plaza = this.entorno.ctx.plaza();
    const jugador = plaza.find((a) => a.id === jugadorId);
    if (!turno || !habilidad || !jugador) return;
    const elegidosEnPlaza = elegidos.flatMap((id) => plaza.find((a) => a.id === id) ?? []);
    const ctx = { ...this.entorno.ctx, despertados: () => this.despertados() };
    this.efectos.aplicar(turno.personaje, jugador, habilidad.alElegir(ctx, jugador, elegidosEnPlaza), true);
  }

  /** El asiento del Imp que se ha elegido a sí mismo, si falta decir quién es el nuevo; si no, null. */
  nuevoImp(): string | null {
    return this.efectos.impQueMuere;
  }

  /** El nuevo Imp: su ficha pasa a ser la del Imp y se le despierta para decírselo. Devuelve el error, si lo hay. */
  elegirNuevoImp(jugadorId: string): string | null {
    return this.efectos.elegirNuevoImp(jugadorId);
  }

  /**
   * Los asientos despertados esta noche por su habilidad (lo que ve la Camarera): los
   * que tienen turno de la suya (el Espía, aunque solo se le mande el grimorio) y a
   * los que el narrador ha mandado algo que no es solo informarles de otros
   * (ver Despertares.despiertos: también a mano, aunque digan que no la usan).
   */
  private despertados(): string[] {
    return [...new Set([...this.turnos.conHabilidadPropia(), ...this.entorno.despiertos()])];
  }

  /** Otra noche (u otra partida): se empieza de cero. */
  olvidar(): void {
    this.restaurar({ turnos: [], impQueMuere: null, colas: [] });
  }

  /** Una copia de cómo va la noche guiada, para volver a ello (ver restaurar). */
  instantanea(): InstantaneaGuiado {
    return structuredClone({ turnos: this.turnos.todos(), impQueMuere: this.efectos.impQueMuere, colas: this.cola.pares() });
  }

  restaurar(instantanea: InstantaneaGuiado): void {
    const { turnos, impQueMuere, colas } = structuredClone(instantanea);
    this.turnos.cargar(turnos);
    this.efectos.impQueMuere = impQueMuere;
    this.cola.cargar(colas);
  }
}
