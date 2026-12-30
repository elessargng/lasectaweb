import { ImagenesSalaModel } from '../../models/sala/ImagenesSalaModel';
import { PERMISOS, type UsoParticipantes } from '../../models/sala/usos/participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';

/**
 * Los casos de uso de cómo se muestra cada uno en la sala: su nombre, su avatar, si
 * ha quitado el sonido y su mano (cómo es y si la levanta). Las reglas están en
 * models/sala/Participantes y en la partida (la mano). Si cambia, avisa para que la
 * sala se mande a todos.
 */
export class PerfilSalaService {
  private readonly usos: UsosSala<UsoParticipantes>;
  private readonly juego: SalaDeJuego;
  /** Las imágenes de la sala (los avatares). */
  private readonly imagenes: ImagenesSalaModel;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.juego = sala.juego;
    this.imagenes = new ImagenesSalaModel(sala.deps.imagenes);
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Su nombre en la sala; vacío, vuelve al de su cuenta (solo con cuenta). */
  cambiarNombre(yoId: string, nombre: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:cambiarNombre', () => this.participantes().perfiles.elegirNombre(yoId, nombre));
  }

  /** Uno de los avatares de la sala o una imagen ya subida a ella, o null: el de por defecto (el de su cuenta, o el logo). */
  cambiarAvatar(yoId: string, avatar: unknown): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:cambiarAvatar', () => {
      const valido = this.imagenes.avatarValido(avatar);
      if (avatar !== null && !valido) return 'Ese avatar no está disponible.';
      this.participantes().perfiles.cambiarAvatar(yoId, valido);
      return null;
    });
  }

  /** Sube una imagen propia como avatar para la sala (su perfil de la web no cambia); contesta su ruta. */
  subirAvatar(yoId: string, imagen: unknown): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:subirAvatar', () => {
      const guardado = this.imagenes.guardarAvatar(imagen);
      if ('error' in guardado) return guardado.error;
      this.participantes().perfiles.cambiarAvatar(yoId, guardado.ruta);
      return { valor: guardado.ruta };
    });
  }

  /** Dice si ha quitado el sonido (no oye a los demás). */
  sonido(yoId: string, sinSonido: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:sonido', () => {
      this.participantes().perfiles.cambiarSonido(yoId, sinSonido);
      return null;
    });
  }

  /** Cómo ven todos su mano (su «skin»). */
  estiloMano(yoId: string, estilo: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:estiloMano', () => this.participantes().manos.elegirEstilo(yoId, estilo));
  }

  /** La forma de su mano (una de las de la sala o el icono de un personaje del guion). */
  elegirMano(yoId: string, forma: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:elegirMano', () => this.juego.partida.manos.elegir(yoId, forma));
  }

  /** Levanta o baja la mano (ver Partida.levantarMano). */
  levantarMano(yoId: string, levantada: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarMano', () => this.juego.partida.manos.levantar(yoId, levantada));
  }

  /** Levanta las dos manos (dos votos): la Banshee. Para bajarlas o dejar una, levantarMano. */
  levantarDosManos(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:levantarDosManos', () => this.juego.partida.manos.levantar(yoId, true, true));
  }

  private participantes() {
    return this.juego.sala.participantes;
  }
}
