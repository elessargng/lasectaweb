import type { Sala } from '../../sala/Sala';
import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'grimorio' | 'fases' | 'cronista' | 'guiado' | 'senalamientos' | 'reloj' | 'nominaciones' | 'despertares'>;

/** El paso del día a la noche y de la noche al día, con lo que se recoge en cada uno. */
export class CicloDiaNoche {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /**
   * Anochece (desde la preparación, la noche 1; desde un día, la siguiente
   * noche): se cierra la nominación abierta y se quitan la calavera y el récord
   * de votos del día.
   */
  irANoche(): void {
    const calavera = this.asientoConCalavera();
    const desdePreparacion = this.p.fases.actual().momento === 'preparacion';
    this.p.fases.anochecer();
    this.p.cronista.anotar({ tipo: 'anochece', desdePreparacion, plaza: this.p.cronista.plaza(), calavera: calavera ? this.p.cronista.asiento(calavera) : null });
    this.recogerElDia();
  }

  /**
   * Amanece: el día de la misma noche. Los despertares de la noche se acaban: no
   * se ven de día y la noche siguiente empieza sin ellos. Lo de la noche no se ve
   * de día (y el reloj se quita).
   */
  amanecer(): void {
    this.p.fases.amanecer();
    this.p.cronista.anotar({ tipo: 'amanece', plaza: this.p.cronista.plaza() });
    this.p.despertares.cerrarTodos();
    this.p.senalamientos.terminar();
    this.p.reloj.quitarReloj();
  }

  /** El asiento que lleva la calavera, si sigue en la plaza. */
  private asientoConCalavera(): string | null {
    const calavera = this.p.grimorio.marca.calavera();
    return calavera && this.sala.plaza.jugador(calavera.jugadorId) ? calavera.jugadorId : null;
  }

  /**
   * Otra noche: el despertar guiado empieza de cero. Lo que se señaló de día no
   * sigue de noche (lo verían otros); el reloj tampoco.
   */
  private recogerElDia(): void {
    this.p.guiado.olvidar();
    this.p.senalamientos.terminar();
    this.p.reloj.quitarReloj();
    this.p.nominaciones.cerrarNominacion();
    this.p.grimorio.marca.desmarcar();
    this.p.nominaciones.ponerRecordDelDia(null);
  }
}
