import { randomUUID } from 'crypto';
import type { Partida } from '../Partida';

type Piezas = Pick<
  Partida,
  | 'npcs' | 'entregas' | 'faroles' | 'nominaciones' | 'senalamientos' | 'reloj' | 'grimorio' | 'bolsa'
  | 'revelacion' | 'acceso' | 'despertares' | 'guiado' | 'declaraciones' | 'recordatoriosNoche' | 'fases' | 'cronista'
>;

/** El empezar de cero: otra partida en la misma sala. */
export class ReinicioDeLaPartida {
  constructor(private readonly p: Piezas) {}

  /**
   * Deja la partida como al principio, en la preparación: sin registro de
   * votaciones, todas las fichas vivas, sin personaje y sin calavera, la bolsa
   * vacía, sin nominación y nadie con acceso al grimorio (las peticiones
   * pendientes siguen). Los jugadores siguen en sus asientos. Lo que se apunte
   * desde ahora es de otra partida.
   */
  limpiarGrimorio(): void {
    this.pararLoQueCorre();
    this.olvidarLaPlaza();
    this.olvidarLoDemas();
    this.p.fases.nuevaPartida();
    this.p.cronista.anotar({ tipo: 'nuevaPartida', partida: randomUUID() });
  }

  private pararLoQueCorre(): void {
    this.p.nominaciones.cerrarNominacion();
    this.p.senalamientos.terminar();
    this.p.reloj.quitarReloj();
  }

  private olvidarLaPlaza(): void {
    this.p.npcs.nuevaPartida();
    this.p.nominaciones.olvidarTodo();
    this.p.grimorio.limpiar();
    this.p.bolsa.olvidar();
    this.p.entregas.olvidar();
    this.p.faroles.vaciar();
  }

  private olvidarLoDemas(): void {
    this.p.revelacion.olvidar();
    this.p.acceso.nuevaPartida();
    this.p.despertares.cerrarTodos();
    this.p.guiado.olvidar();
    this.p.declaraciones.olvidar();
    this.p.recordatoriosNoche.olvidar();
  }
}
