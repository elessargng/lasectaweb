import type { EstrategiaNarrador } from '../../models/narradorVirtual/estrategias/EstrategiaNarrador';
import { EsperandoJugadores } from '../../models/narradorVirtual/etapas/EsperandoJugadores';
import { FRASES } from '../../models/narradorVirtual/frases';
import { NARRADORES_VIRTUALES } from '../../models/narradorVirtual/narradores';
import type { OpcionesNarradorVirtual } from '../../models/narradorVirtual/NarradorVirtual';
import { prepararPartida } from '../../models/narradorVirtual/preparacion';
import type { EstrategiasNarrador } from './EstrategiasNarrador';
import type { EtapaEnCurso } from './EtapaEnCurso';
import type { PiezasMotor } from './piezasNarradorVirtual';

/** Lo que la llegada usa del narrador virtual: con qué decidirá y cómo se va si no puede preparar la partida. */
export interface DeLaLlegada {
  estrategias: EstrategiasNarrador;
  quitar: () => void;
}

/**
 * Cómo llega el narrador virtual a una sala: se sienta a narrar (si cabe), prepara
 * la partida (el guion, la bolsa, la plaza), saluda y se queda esperando jugadores.
 */
export class LlegadaNarrador {
  constructor(
    private readonly piezas: PiezasMotor,
    private readonly enCurso: EtapaEnCurso,
    private readonly de: DeLaLlegada,
  ) {}

  /** Lo añade (preparando la partida) en nombre de `creador`. Devuelve el error, si lo hay. */
  async empezar(creador: string, opciones: OpcionesNarradorVirtual): Promise<string | null> {
    const ocupada = this.ocupada(opciones.jugadores);
    if (ocupada) return ocupada;
    const estrategia = await this.de.estrategias.para(opciones.narrador, creador);
    if (typeof estrategia === 'string') return estrategia;
    // Mientras se comprobaba el modelo, puede haber cambiado la sala
    return this.ocupada(opciones.jugadores) ?? this.anadir(creador, opciones, estrategia);
  }

  /** Por qué no cabe un narrador virtual con esos jugadores (ya hay narrador, o más sentados), o null. */
  private ocupada(jugadores: number): string | null {
    const { sala, partida } = this.piezas.juego;
    if (sala.participantes.papeles.hayNarrador()) return 'La sala ya tiene narrador.';
    const sentados = partida.plaza().filter((a) => a.participanteId).length;
    return sentados > jugadores ? `Ya hay ${sentados} jugadores sentados: elige al menos ${sentados}.` : null;
  }

  private async anadir(creador: string, opciones: OpcionesNarradorVirtual, estrategia: EstrategiaNarrador): Promise<string | null> {
    const { narrador, guion, jugadores } = opciones;
    const datos = NARRADORES_VIRTUALES.find((n) => n.id === narrador)!;
    const participante = this.piezas.juego.narrador.anadir({ id: narrador, creador, guion, jugadores }, datos.nombre, datos.avatar);
    this.enCurso.preparar(estrategia);
    const error = await this.prepararPartida(participante, creador, opciones);
    if (error) this.de.quitar();
    return error ?? this.saludar();
  }

  /**
   * Pone el guion, llena la bolsa (sin repetir las últimas de quien lo añade) y deja la plaza lista. Devuelve el
   * error, si lo hay. Si no se pueden leer o apuntar las bolsas recientes, la partida sigue igual.
   */
  private async prepararPartida(participante: string, creador: string, { guion, jugadores }: OpcionesNarradorVirtual): Promise<string | null> {
    const { juego, plazaDe, azar, bolsas } = this.piezas;
    const recientes = (await bolsas?.de(creador).catch(() => null)) ?? [];
    const decidir = this.enCurso.decisiones().decidir;
    const preparada = await prepararPartida(juego, plazaDe(participante), decidir, { guion, jugadores, azar, recientes });
    if ('error' in preparada) return preparada.error;
    this.enCurso.apartar(preparada.fuera);
    void bolsas?.apuntar(creador, [...preparada.personajes, ...preparada.fuera.map((f) => f.personaje)]).catch(() => undefined);
    return null;
  }

  /** Saluda al llegar (lo oyen y lo ven todos al pasar a esperar jugadores). */
  private async saludar(): Promise<null> {
    this.enCurso.contexto().decir(FRASES.saludo(this.piezas.azar));
    await this.enCurso.pasarA(new EsperandoJugadores());
    return null;
  }
}
