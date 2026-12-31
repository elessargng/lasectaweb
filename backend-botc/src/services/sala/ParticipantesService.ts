import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { type UsoParticipantes, PERMISOS } from '../../models/sala/usos/participantes';
import type { CambioAsientosDto } from '../../dto/sala/CambioAsientosDto';

/**
 * Los casos de uso de dónde está cada uno en la sala y con qué papel: los asientos,
 * los papeles (narrador, jugador, visitante), quién ve el grimorio y a quién se
 * saca. Las reglas están en models/sala (Participantes, Sala) y en la partida (el
 * acceso al grimorio). Si cambia, avisa para que la sala se mande a todos. Cómo se
 * muestra cada uno (nombre, avatar, mano), en PerfilSalaService.
 */
export class ParticipantesService {
  private readonly usos: UsosSala<UsoParticipantes>;
  private readonly juego: SalaDeJuego;
  /** Cierra la conexión de quien ha sido expulsado. */
  private readonly cerrarConexion: (conexion: string) => void;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.juego = sala.juego;
    this.cerrarConexion = (conexion) => sala.difusion.canal.expulsar(conexion, 'narrador');
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Un visitante se sienta en un asiento libre y pasa a jugador. */
  sentarse(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:sentarse', () => this.juego.sala.sentar(yoId, jugadorId));
  }

  /** Un jugador deja su asiento y vuelve a visitante. */
  levantarse(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarse', () => {
      this.juego.sala.levantar(yoId);
      return null;
    });
  }

  /** Un visitante pide ver el grimorio del narrador (los narradores lo aceptan o lo rechazan). */
  solicitarGrimorio(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:solicitarGrimorio', () => {
      this.juego.partida.acceso.cambiar(yoId, 'solicitado');
      return null;
    });
  }

  /** El narrador responde a quien ha pedido ver el grimorio. */
  accesoGrimorio(yoId: string, participanteId: string, conceder: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:accesoGrimorio', () => this.juego.partida.acceso.responder(participanteId, conceder));
  }

  hacerseNarrador(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:hacerseNarrador', () => {
      this.participantes().papeles.cambiarRol(yoId, 'narrador');
      return null;
    });
  }

  dejarDeNarrar(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:dejarDeNarrar', () => {
      this.participantes().papeles.cambiarRol(yoId, 'visitante');
      return null;
    });
  }

  /** Un narrador hace narrador a otro (visitante o jugador). */
  nombrarNarrador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:nombrarNarrador', () => this.participantes().papeles.nombrarNarrador(participanteId));
  }

  /** Un narrador quita el papel a otro narrador (pasa a visitante). */
  quitarNarrador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:quitarNarrador', () => this.participantes().papeles.quitarNarrador(yoId, participanteId));
  }

  /** Un narrador levanta a un jugador de su asiento: vuelve a visitante. */
  levantarJugador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarJugador', () => this.juego.sala.levantarJugador(participanteId));
  }

  /** Un narrador saca de la sala a un jugador o visitante (y se cierra su conexión). */
  expulsar(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:expulsar', () => {
      const r = this.participantes().salidas.expulsarDeLaSala(participanteId);
      if ('error' in r) return r.error;
      if (r.conexion) this.cerrarConexion(r.conexion);
      return null;
    });
  }

  /** Cambia los asientos (ver Sala.cambiarAsientos). */
  asientos(yoId: string, cambio: CambioAsientosDto): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:asientos', () => this.juego.sala.cambiarAsientos(cambio));
  }

  private participantes() {
    return this.juego.sala.participantes;
  }
}
