import type { SalaDto } from '../../dto/sala/SalaDto';
import type { Conversaciones } from '../../models/sala/Conversaciones';
import type { Participante } from '../../models/sala/Participantes';
import { accionesPermitidas } from '../../models/sala/usos/todos';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { DifusorSala } from './puertos';
import { VistaPartida, type ContextoVista } from './VistaPartida';

/** Hasta que se le da un difusor, la sala no avisa a nadie (y ninguna conexión sigue abierta). */
const SIN_DIFUSOR: DifusorSala = {
  estado: () => {},
  guion: () => {},
  historial: () => {},
  voz: () => {},
  mensaje: () => {},
  susurro: () => {},
  expulsar: () => {},
  sigueAbierta: () => false,
};

/** Lo que hace falta para mandar la sala: la sala de juego, sus conversaciones y si tiene videollamada. */
export interface PiezasDifusion {
  juego: SalaDeJuego;
  conversaciones: Conversaciones;
  video: boolean;
}

/**
 * Cómo se manda una sala a los suyos (clase común a los servicios de la sala): tras
 * cada cambio, a cada conexión lo que le toca ver; y el guion, aparte, solo cuando
 * cambia. Lo que tiene que ponerse al día antes de mandarla (el vídeo) o enterarse
 * después (el narrador virtual, el guardado) se apunta aquí.
 */
export class DifusionSala {
  /** Por dónde se manda lo que pasa en la sala (ver DifusorSala): también lo que no es la sala entera (un mensaje, la voz, sacar a alguien). */
  canal: DifusorSala = SIN_DIFUSOR;
  /** El guion no va en cada estado: se manda aparte, solo cuando cambia y a quien entra. */
  private versionGuionMandada: number;
  /** Desde cuándo no hay nadie conectado (ms), o null si hay alguien: una sala vacía se acaba cerrando. */
  private sinNadieDesde: number | null = Date.now();
  /** Cerrada, ya no avisa a nadie (aunque le quede algún temporizador por saltar). */
  private cerrada = false;
  private readonly antes: (() => void)[] = [];
  private readonly despues: (() => void)[] = [];

  constructor(private readonly piezas: PiezasDifusion) {
    this.versionGuionMandada = piezas.juego.partida.guion.version();
  }

  /** Algo que poner al día justo antes de mandar la sala. */
  antesDeDifundir(gancho: () => void): void {
    this.antes.push(gancho);
  }

  /** Algo que hacer cada vez que se ha mandado la sala. */
  trasDifundir(gancho: () => void): void {
    this.despues.push(gancho);
  }

  /** La sala ha cambiado por una acción: se manda a todos (y el guion, si ha cambiado). */
  readonly alCambiar = (): void => {
    this.mandarGuionSiCambia();
    this.difundir();
  };

  /** Todo al día con la sala, a cada uno lo suyo, y se avisa a quien espera a que se mande. */
  readonly difundir = (): void => {
    if (this.cerrada) return;
    this.mirarSiHayAlguien();
    // Las conversaciones, al día con la sala (papeles, fase, quién está)
    this.piezas.conversaciones.depurar();
    for (const gancho of this.antes) gancho();
    this.canal.estado(this.estados());
    for (const gancho of this.despues) gancho();
  };

  /** El guion que hay se da por mandado (recuperada la sala, le llega a cada uno al entrar). */
  guionAlDia(): void {
    this.versionGuionMandada = this.piezas.juego.partida.guion.version();
  }

  /** Desde cuándo no hay nadie conectado (ms), o null si hay alguien. */
  vaciaDesde(): number | null {
    return this.sinNadieDesde;
  }

  cerrar(): void {
    this.cerrada = true;
  }

  estaCerrada(): boolean {
    return this.cerrada;
  }

  private mandarGuionSiCambia(): void {
    const { guion } = this.piezas.juego.partida;
    if (guion.version() === this.versionGuionMandada) return;
    this.versionGuionMandada = guion.version();
    this.canal.guion(guion.actual());
  }

  /** Lo que ve cada conexión de la sala (ver VistaPartida). */
  private estados(): { conexion: string; estado: SalaDto }[] {
    const { participantes } = this.piezas.juego.sala;
    const vista = new VistaPartida(this.piezas.juego, this.contextoVista());
    return participantes.conexiones().map(({ socketId, clave }) => ({ conexion: socketId, estado: vista.para(participantes.participanteDe(clave)!) }));
  }

  /** Lo que se ve de la sala además de la partida, para montar lo que ve cada uno. */
  private contextoVista(): ContextoVista {
    const { juego, conversaciones, video } = this.piezas;
    return {
      conversaciones: conversaciones.lista(),
      invitacionesDe: (participanteId: string) => conversaciones.invitacionesDe(participanteId),
      video,
      accionesDe: (yo: Participante) => accionesPermitidas(juego, yo),
    };
  }

  /** Apunta desde cuándo no hay nadie conectado (ver vaciaDesde). */
  private mirarSiHayAlguien(): void {
    const hayAlguien = this.piezas.juego.sala.participantes.conexiones().length > 0;
    this.sinNadieDesde = hayAlguien ? null : (this.sinNadieDesde ?? Date.now());
  }
}
