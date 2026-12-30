import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import { ImagenesSalaModel } from '../../models/sala/ImagenesSalaModel';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_PARTICIPANTES, type UsoParticipantes, PERMISOS } from '../../models/sala/usos/participantes';
import type { CambioAsientosDto } from '../../dto/sala/CambioAsientosDto';

/**
 * Los casos de uso de quién está en la sala y dónde: el nombre, el avatar, la mano,
 * los asientos, los papeles (narrador, jugador, visitante) y quién ve el grimorio.
 * Las reglas están en models/sala (Participantes, Sala) y en la partida (la mano, el
 * acceso al grimorio). Si cambia, avisa para que la sala se mande a todos.
 */
export class ParticipantesService {
  private readonly usos: UsosSala<UsoParticipantes>;

  private readonly juego: SalaDeJuego;
  /** Las imágenes de la sala (los avatares). */
  private readonly imagenes: ImagenesSalaModel;
  /** Cierra la conexión de quien ha sido expulsado. */
  private readonly cerrarConexion: (conexion: string) => void;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.juego = sala.juego;
    this.imagenes = new ImagenesSalaModel(sala.deps.imagenes);
    this.cerrarConexion = (conexion) => sala.difusion.canal.expulsar(conexion, 'narrador');
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Lo que puede hacer ahora (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_PARTICIPANTES);
  }

  /** Su nombre en la sala; vacío, vuelve al de su cuenta (solo con cuenta). */
  cambiarNombre(yoId: string, nombre: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:cambiarNombre', () => this.participantes().elegirNombre(yoId, nombre));
  }

  /** Uno de los avatares de la sala o una imagen ya subida a ella, o null: el de por defecto (el de su cuenta, o el logo). */
  cambiarAvatar(yoId: string, avatar: unknown): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:cambiarAvatar', () => {
      const valido = this.imagenes.avatarValido(avatar);
      if (avatar !== null && !valido) return 'Ese avatar no está disponible.';
      this.participantes().cambiarAvatar(yoId, valido);
      return null;
    });
  }

  /** Sube una imagen propia como avatar para la sala (su perfil de la web no cambia); contesta su ruta. */
  subirAvatar(yoId: string, imagen: unknown): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:subirAvatar', () => {
      const guardado = this.imagenes.guardarAvatar(imagen);
      if ('error' in guardado) return guardado.error;
      this.participantes().cambiarAvatar(yoId, guardado.ruta);
      return { valor: guardado.ruta };
    });
  }

  /** Dice si ha quitado el sonido (no oye a los demás). */
  sonido(yoId: string, sinSonido: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:sonido', () => {
      this.participantes().cambiarSonido(yoId, sinSonido);
      return null;
    });
  }

  /** Cómo ven todos su mano (su «skin»). */
  estiloMano(yoId: string, estilo: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:estiloMano', () => this.participantes().elegirEstiloMano(yoId, estilo));
  }

  /** La forma de su mano (una de las de la sala o el icono de un personaje del guion). */
  elegirMano(yoId: string, forma: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:elegirMano', () => this.juego.partida.elegirMano(yoId, forma));
  }

  /** Levanta o baja la mano (ver Partida.levantarMano). */
  levantarMano(yoId: string, levantada: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarMano', () => this.juego.partida.levantarMano(yoId, levantada));
  }

  /** Levanta las dos manos (dos votos): la Banshee. Para bajarlas o dejar una, levantarMano. */
  levantarDosManos(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarDosManos', () => this.juego.partida.levantarMano(yoId, true, true));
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
    return this.usos.hacer(yoId, 'sala:accesoGrimorio', () => this.juego.partida.responderAcceso(participanteId, conceder));
  }

  hacerseNarrador(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:hacerseNarrador', () => {
      this.participantes().cambiarRol(yoId, 'narrador');
      return null;
    });
  }

  dejarDeNarrar(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:dejarDeNarrar', () => {
      this.participantes().cambiarRol(yoId, 'visitante');
      return null;
    });
  }

  /** Un narrador hace narrador a otro (visitante o jugador). */
  nombrarNarrador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:nombrarNarrador', () => this.participantes().nombrarNarrador(participanteId));
  }

  /** Un narrador quita el papel a otro narrador (pasa a visitante). */
  quitarNarrador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:quitarNarrador', () => this.participantes().quitarNarrador(yoId, participanteId));
  }

  /** Un narrador levanta a un jugador de su asiento: vuelve a visitante. */
  levantarJugador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarJugador', () => this.juego.sala.levantarJugador(participanteId));
  }

  /** Un narrador saca de la sala a un jugador o visitante (y se cierra su conexión). */
  expulsar(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:expulsar', () => {
      const r = this.participantes().expulsarDeLaSala(participanteId);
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
