import type { HabilidadNoche } from '../../partida/DespertarGuiado';
import { habilidadesDelGuion } from '../../partida/habilidades';
import { elegirVarios } from '../estrategias/EstrategiaNarrador';
import type { ContextoEtapa } from '../etapas/Etapa';
import { describirPersonaje, opcionesDeAsientos } from '../grimorio';
import { ESPERA_ENTENDIDO_MS, type EntendidosDeNoche } from './EntendidosDeNoche';
import type { EsperasDeNoche } from './EsperasDeNoche';
import { cumplirRequisitos } from './requisitos';
import { resolverRevision } from './revisiones';

/** Las vueltas que da una fila como mucho (falta → listo → esperando → revisar → hecho), por si algo no avanza. */
const VUELTAS_MAX = 12;

type Asientos = Parameters<typeof opcionesDeAsientos>[1];

/**
 * Las filas del orden de noche: de cada una cumple lo que falta, la despierta, espera
 * a que elija (o elige él por un asiento libre) y revisa lo que haya que revisar.
 */
export class FilasDeNoche {
  constructor(
    private readonly esperas: EsperasDeNoche,
    private readonly entendidos: EntendidosDeNoche,
  ) {}

  /** Lleva una fila del orden de noche hasta hecha (o hasta ver que no le toca despertar). */
  async resolver(ctx: ContextoEtapa, personaje: string): Promise<void> {
    for (let vuelta = 0; vuelta < VUELTAS_MAX; vuelta++) {
      this.esperas.seguirSiNoCancelada();
      const fila = this.fila(ctx, personaje);
      if (!fila || !(await this.avanzar(ctx, fila))) return;
    }
  }

  private fila(ctx: ContextoEtapa, personaje: string): HabilidadNoche | undefined {
    return ctx.juego.partida.guiado.habilidadesNoche().find((h) => h.personaje === personaje);
  }

  /** Da el paso que le toca a la fila; false: no hay más que hacer con ella. */
  private async avanzar(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<boolean> {
    if (fila.estado === 'falta') return cumplirRequisitos(ctx, fila);
    if (fila.estado === 'listo') return (await ctx.plaza.despertarHabilidad(fila.personaje)).ok;
    if (fila.estado === 'esperando') return this.esperarEleccion(ctx, fila);
    if (fila.estado === 'revisar') return this.revisar(ctx, fila);
    return false;
  }

  /** Droison y sin sus recordatorios (la Lavandera): se ponen antes, así hay una de verdad de la que partir. */
  private async revisar(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<boolean> {
    if (fila.avisos.some((a) => a.tipo === 'faltaRecordatorio') && (await cumplirRequisitos(ctx, fila))) return true;
    return resolverRevision(ctx, fila);
  }

  /**
   * Espera a que elija; por un asiento libre, elige él (cuenta como un jugador). Si aún
   * no se le ha pedido (espera a que entienda lo anterior: ver DespertarGuiado), se le recuerda.
   */
  private async esperarEleccion(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<true> {
    await this.elegirPorAsientoLibre(ctx, fila);
    const { guiado } = ctx.juego.partida;
    const elegido = () => this.fila(ctx, fila.personaje)?.estado !== 'esperando';
    while (!(await this.esperas.hastaComoMucho(ctx, elegido, ESPERA_ENTENDIDO_MS))) {
      await this.entendidos.recordar(ctx, fila.jugadores.filter((id) => !guiado.eleccionPendiente(id)));
    }
    return true;
  }

  private async elegirPorAsientoLibre(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<void> {
    const { partida } = ctx.juego;
    const eleccion = habilidadesDelGuion(partida.guion.ids()).get(fila.personaje)?.eleccion;
    const jugador = partida.plaza().find((a) => a.id === fila.jugador);
    if (!eleccion || !jugador || jugador.participanteId) return;
    const posibles = partida.plaza().filter((a) => eleccion.puedeElegirse || a.id !== jugador.id);
    const elegidos = await elegirVarios((d) => ctx.decidir(d), this.pregunta(ctx, fila, posibles), eleccion.cantidad);
    await ctx.plaza.enviarDespertar(jugador.id, { ficha: 'jugador', jugadores: elegidos.map((a) => a.id) });
  }

  private pregunta(ctx: ContextoEtapa, fila: HabilidadNoche, posibles: Asientos) {
    return {
      motivo: 'asientoLibre' as const,
      pregunta: `Lo que elige ${describirPersonaje(ctx.juego, fila.personaje)} en un asiento libre (elige el narrador por él).`,
      opciones: opcionesDeAsientos(ctx.juego, posibles),
      sujeto: fila.jugador,
    };
  }
}
