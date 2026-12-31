import type { SalaResumenDto } from '../../dto/sala/SalaResumenDto';
import { Conversaciones } from '../../models/sala/Conversaciones';
import { SalaDeJuego } from '../../models/SalaDeJuego';
import { resumenDeSala } from '../../models/salas/resumenDeSala';
import { dependenciasDeLaSala } from './dependenciasSala';
import { DifusionSala } from './DifusionSala';
import { GuardadoSala } from './GuardadoSala';
import { MotorNarradorVirtual } from './MotorNarradorVirtual';
import { guardarAlTerminar } from './partidasJugadas';
import { piezasNarradorVirtual } from './piezasNarradorVirtual';
import type { DependenciasSala, DifusorSala } from './puertos';

/**
 * Una sala de juego abierta, con su nombre, que es el de su enlace (las que hay,
 * en SalasService): lo que comparten los servicios de esa sala (BolsaService,
 * ChatService…), que la reciben al crearse. La sala de juego, sus conversaciones,
 * cómo se manda a los suyos tras cada cambio, su narrador virtual y su guardado.
 */
export class SalaCompartida {
  readonly juego: SalaDeJuego;
  readonly conversaciones: Conversaciones;
  readonly difusion: DifusionSala;
  /** El narrador virtual: existe desde que se abre la sala, para retomarlo tras un reinicio. */
  readonly narrador: MotorNarradorVirtual;
  readonly guardado: GuardadoSala;
  private readonly alCerrar: (() => Promise<void>)[] = [];

  constructor(
    readonly nombre: string,
    readonly deps: DependenciasSala = dependenciasDeLaSala(),
  ) {
    const juego = (this.juego = new SalaDeJuego(deps.azar, deps.cambioSinHecho));
    const conversaciones = (this.conversaciones = new Conversaciones(juego));
    const difusion = (this.difusion = new DifusionSala({ juego, conversaciones, video: !!deps.video }));
    const narrador = (this.narrador = new MotorNarradorVirtual(piezasNarradorVirtual({ juego, deps, difusion })));
    this.guardado = this.enlazar(new GuardadoSala({ nombre, deps, juego, narrador, difusion }));
  }

  /** Cada vez que se manda la sala, el narrador virtual mira si le toca algo y se guarda; lo que cambia solo también se manda. */
  private enlazar(guardado: GuardadoSala): GuardadoSala {
    const { juego, difusion } = this;
    difusion.trasDifundir(() => this.narrador.alCambiarSala());
    difusion.trasDifundir(() => guardado.guardarPronto());
    // La votación avanza sola con el tiempo: cada paso se manda a todos.
    juego.partida.alCambiarSola = difusion.difundir;
    guardarAlTerminar(juego, this.deps, difusion.difundir);
    return guardado;
  }

  /** La sala ha cambiado: se manda a todos (lo que se le pasa a cada caso de uso: ver UsosSala). */
  get alCambiar(): () => void {
    return this.difusion.alCambiar;
  }

  /** Por dónde se manda lo que pasa en la sala (ver DifusorSala). */
  difundirCon(difusor: DifusorSala): void {
    this.difusion.canal = difusor;
  }

  /** Algo que cerrar cuando se cierre la sala (sus salas de vídeo). */
  alCerrarse(cerrar: () => Promise<void>): void {
    this.alCerrar.push(cerrar);
  }

  /**
   * La sala, recién creada: si hoy toca una skin de temporada, empieza con ella (el
   * narrador puede cambiarla o quitarla). Si no se puede saber, se queda sin skin.
   */
  async estrenar(): Promise<void> {
    const temporada = await this.deps.skins?.deTemporada?.().catch((err) => {
      console.error('[SALA] No se ha podido mirar la skin de temporada:', err);
      return null;
    });
    if (temporada) this.juego.partida.configuracion.cambiar({ skin: temporada.id });
  }

  /** Recupera su partida en curso, si la guardó antes de un reinicio (ver GuardadoSala). */
  recuperar(): Promise<boolean> {
    return this.guardado.recuperar();
  }

  guardarAhora(): Promise<void> {
    return this.guardado.guardarAhora();
  }

  /**
   * Cierra la sala (vacía): se va el narrador virtual, espera a lo que se estuviera
   * guardando y cierra sus salas de vídeo. Ya no avisa a nadie ni se guarda más.
   */
  async cerrar(): Promise<void> {
    this.difusion.cerrar();
    this.narrador.quitar();
    await this.guardado.terminado();
    await Promise.all(this.alCerrar.map((cerrar) => cerrar()));
  }

  /** Lo que se ve de la sala en la lista de salas. */
  resumen(): SalaResumenDto {
    return resumenDeSala(this.nombre, this.juego);
  }

  /** Desde cuándo no hay nadie conectado (ms), o null si hay alguien. */
  vaciaDesde(): number | null {
    return this.difusion.vaciaDesde();
  }
}

/** Lo que usa de su sala un servicio que solo hace casos de uso sobre la partida: la sala de juego y el aviso de que ha cambiado. */
export type SalaDeUsos = Pick<SalaCompartida, 'juego' | 'alCambiar'>;
