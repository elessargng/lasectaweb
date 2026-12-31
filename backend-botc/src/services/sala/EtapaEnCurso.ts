import type { EstrategiaNarrador } from '../../models/narradorVirtual/estrategias/EstrategiaNarrador';
import { TontoYTu } from '../../models/narradorVirtual/estrategias/TontoYTu';
import { decisionesDe, type ContextoEtapa, type Etapa } from '../../models/narradorVirtual/etapas/Etapa';
import type { FueraDeLaBolsa } from '../../models/narradorVirtual/preparacion';
import { EN_PARTIDA } from '../../models/sala/usos/narradorVirtual';
import type { PiezasMotor } from './piezasNarradorVirtual';

/**
 * Por dónde va el narrador virtual de una sala (patrón Estado): la etapa en curso,
 * la estrategia con la que decide y lo que tiene a mano cada etapa para llevar la
 * partida (su contexto). Pasar a otra etapa se manda a todos.
 */
export class EtapaEnCurso {
  private etapa: Etapa | null = null;
  private estrategia: EstrategiaNarrador | null = null;
  /** Lo que salió pero no va en la bolsa (el Borracho, y qué cree ser): se pone la primera noche. */
  private fuera: FueraDeLaBolsa[] = [];
  /** Tras pasar a otra etapa: por si ya le toca algo (la plaza ya estaba llena). */
  alPasar: () => void = () => {};

  constructor(private readonly piezas: PiezasMotor) {}

  actual(): Etapa | null {
    return this.etapa;
  }

  /** Si está en plena partida (ni esperando jugadores ni revelando). */
  enPartida(): boolean {
    return !!this.etapa && EN_PARTIDA.includes(this.etapa.id);
  }

  /** Con qué estrategia decide (si se cambia a media partida, la nueva) y lo que quedó fuera de la bolsa. */
  preparar(estrategia: EstrategiaNarrador, fuera: FueraDeLaBolsa[] = this.fuera): void {
    this.estrategia = estrategia;
    this.fuera = fuera;
  }

  /** Preparada la partida: lo que salió pero no va en la bolsa. */
  apartar(fuera: FueraDeLaBolsa[]): void {
    this.fuera = fuera;
  }

  /** Lo que salió pero no va en la bolsa (ver `prepararPartida`). */
  fueraDeLaBolsa(): FueraDeLaBolsa[] {
    return [...this.fuera];
  }

  /** Las decisiones con la estrategia de ahora. */
  decisiones(): Pick<ContextoEtapa, 'decidir' | 'siONo'> {
    return decisionesDe(this.piezas.juego, () => this.estrategia ?? new TontoYTu(this.piezas.azar));
  }

  /** Lo que tiene cada etapa a mano. Sin narrador virtual, falla. */
  contexto(): ContextoEtapa {
    const { juego, azar, temporizador, plazaDe } = this.piezas;
    const narrador = juego.narrador.actual();
    if (!narrador || !this.estrategia) throw new Error('No hay narrador virtual.');
    const deLaSala = { juego, azar, temporizador, plaza: plazaDe(narrador.participante) };
    const suyo = { decir: (texto: string) => this.decir(texto), pasarA: (etapa: Etapa) => this.pasarA(etapa), fueraDeLaBolsa: () => this.fueraDeLaBolsa() };
    return { ...deLaSala, ...this.decisiones(), ...suyo };
  }

  /** Lo dice en voz alta (y queda escrito como su última frase). */
  decir(texto: string): void {
    this.piezas.juego.narrador.actualizar({ frase: texto });
    this.piezas.voz.decir(texto);
  }

  async pasarA(etapa: Etapa): Promise<void> {
    this.etapa?.alSalir?.();
    this.etapa = etapa;
    this.piezas.juego.narrador.actualizar({ etapa: etapa.id });
    this.piezas.difundir();
    await etapa.alEntrar?.(this.contexto());
    this.alPasar();
  }

  /** Se va el narrador virtual: deja su etapa (que cancela lo que tuviera programado) y lo demás. */
  soltar(): void {
    this.etapa?.alSalir?.();
    this.etapa = null;
    this.estrategia = null;
    this.fuera = [];
  }
}
