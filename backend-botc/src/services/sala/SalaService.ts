import type { SalaLlegadaDto } from '../../dto/sala/SalaLlegadaDto';
import type { RespuestaAccion } from '../../models/narradorVirtual/puertos';
import { ImagenesSalaModel } from '../../models/sala/ImagenesSalaModel';
import { limpiarNombreSala, SALA_AVATAR_INVITADO, type Participante } from '../../models/sala/Participantes';
import type { SalaCompartida } from './SalaCompartida';

/** Quien llega a la sala, antes de entrar. */
export interface PeticionLlegada {
  /** El usuario de la web (con su token ya comprobado), o null si entra como invitado. */
  usuario: { id: string; username: string } | null;
  /** El nombre con el que entra el invitado. */
  nombre?: unknown;
  /** El nombre y el avatar que prefiere mostrar, si los cambió. */
  alias?: unknown;
  avatar?: unknown;
  /** Su id de cliente, para recuperar el sitio si se reconecta. */
  clienteId: string | null;
}

/** Por qué no puede entrar: sin nombre, o con el de otro (el cliente lo devuelve a elegir otro). */
export type ErrorLlegada = 'SIN_NOMBRE' | 'NOMBRE_OCUPADO';

/** Cómo se contesta a quien pide algo; se le contesta antes de difundir la sala, para que le llegue antes. */
export type Responder<R = RespuestaAccion> = (respuesta: R) => void;

/**
 * Quién entra y sale de una sala de juego en tiempo real (lo que se hace en ella,
 * en el servicio de cada parte: BolsaService, ChatService…): identifica a quien
 * llega, lo conecta y lo desconecta. Tras cada cambio, la sala se manda entera a
 * todos (ver SalaCompartida).
 */
export class SalaService {
  private readonly imagenes: ImagenesSalaModel;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(private readonly sala: SalaCompartida) {
    this.imagenes = new ImagenesSalaModel(sala.deps.imagenes);
  }

  /**
   * Identifica a quien llega: con su cuenta o, sin ella, con el nombre con el que
   * entra, que no puede usar ya otro. Aún no entra (ver conectar).
   */
  async llegada({ usuario, nombre, alias, avatar, clienteId }: PeticionLlegada): Promise<SalaLlegadaDto | { error: ErrorLlegada }> {
    const { imagenes } = this;
    const { contarPartidas, avatarDe } = this.sala.deps;
    if (usuario) {
      return {
        cuenta: {
          usuarioId: usuario.id,
          partidasJugadas: contarPartidas ? await contarPartidas(usuario.id).catch(() => null) : null,
        },
        nombreBase: usuario.username,
        alias: limpiarNombreSala(alias),
        avatarPorDefecto: avatarDe ? await avatarDe(usuario.id).catch(() => null) : null,
        avatarElegido: imagenes.avatarValido(avatar),
      };
    }
    const nombreBase = limpiarNombreSala(nombre);
    if (!nombreBase) return { error: 'SIN_NOMBRE' };
    const llegada: SalaLlegadaDto = {
      cuenta: null,
      nombreBase,
      alias: limpiarNombreSala(alias),
      avatarPorDefecto: SALA_AVATAR_INVITADO,
      avatarElegido: imagenes.avatarValido(avatar),
    };
    const nombreFinal = llegada.alias || llegada.nombreBase;
    if (!this.sala.juego.sala.participantes.llegadas.nombreLibreParaInvitado(nombreFinal, clienteId, (c) => this.sala.difusion.canal.sigueAbierta(c))) {
      return { error: 'NOMBRE_OCUPADO' };
    }
    return llegada;
  }

  /**
   * Entra en la sala (o vuelve a su sitio) por una conexión: devuelve su clave. Le
   * llegan el guion y la sala. Si su cuenta ya estaba en la sala desde otra
   * conexión, a esa se la saca.
   */
  conectar(conexion: string, clienteId: string | null, llegada: SalaLlegadaDto): string {
    const { juego, difusion, guardado } = this.sala;
    difusion.canal.guion(juego.partida.guion.actual(), conexion);
    const { clave, expulsar } = juego.sala.participantes.llegadas.conectar(conexion, clienteId, llegada, (c) => difusion.canal.sigueAbierta(c));
    if (expulsar) difusion.canal.expulsar(expulsar, 'otraConexion');
    const yo = this.participanteDe(clave);
    if (yo) guardado.volverASuSitio(yo.id);
    difusion.difundir();
    return clave;
  }

  participanteDe(clave: string): Participante | undefined {
    return this.sala.juego.sala.participantes.participanteDe(clave);
  }

  /** Se corta su conexión: si se va a propósito («Salir»), sale ya; si no, se le guarda el sitio un rato. */
  desconectar(clave: string, conexion: string, aProposito: boolean): void {
    const { difundir } = this.sala.difusion;
    const { participantes } = this.sala.juego.sala;
    if (aProposito) participantes.salidas.salir(clave, conexion);
    else participantes.salidas.desconectar(clave, conexion, difundir);
    difundir();
  }
}
