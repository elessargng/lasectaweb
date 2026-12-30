import { SalaService } from '../../services/sala/SalaService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import { usuarioDelToken } from '@lasecta/backend-comun/controllers/middlewares/auth';
import type { SalaLlegadaDto } from '../../dto/sala/SalaLlegadaDto';

/** Quién pide algo (como req.user en la API): su clave en la sala y su conexión. */
export interface Sesion {
  clave: string;
  conexion: string;
}

/** Con qué se llega a la sala, ya comprobado: con esto se entra al conectar. */
export interface Credenciales {
  llegada: SalaLlegadaDto;
  clienteId: string | null;
}

/** Los campos de una petición; si no es un objeto, ninguno. */
const campos = (peticion: unknown): Record<string, unknown> =>
  typeof peticion === 'object' && peticion !== null ? (peticion as Record<string, unknown>) : {};

/**
 * Quién entra y sale de la sala de juego en tiempo real (hoy por WebSocket, ver
 * controllers/rutas/salaPorSocket): identifica a quien llega y se lo pasa a
 * SalaService. Lo que cambia le llega a cada uno por el difusor, no por aquí.
 */
export class SalaController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly salaService = new SalaService(sala),
  ) {}

  /**
   * Quien llega trae su token de la web o, sin cuenta, el nombre con el que entra;
   * el nombre y el avatar que prefiere mostrar, si los cambió; y su id de cliente
   * para recuperar el sitio si se reconecta. Aún no entra (ver entrar).
   * Con un token que ya no vale, SESION_CADUCADA: el cliente reconoce este error y da la sesión por cerrada.
   */
  identificar = async (datos: unknown): Promise<Credenciales | { error: string }> => {
    const { token, nombre, alias, avatar, clienteId } = campos(datos);
    const conToken = typeof token === 'string' && !!token;
    const usuario = conToken ? usuarioDelToken(token) : null;
    if (conToken && !usuario) return { error: 'SESION_CADUCADA' };
    const cliente = typeof clienteId === 'string' && clienteId ? clienteId.slice(0, 64) : null;
    const llegada = await this.salaService.llegada({ usuario, nombre, alias, avatar, clienteId: cliente });
    return 'error' in llegada ? llegada : { llegada, clienteId: cliente };
  };

  entrar = (conexion: string, { llegada, clienteId }: Credenciales): Sesion => ({
    clave: this.salaService.conectar(conexion, clienteId, llegada),
    conexion,
  });

  /** Si se va a propósito («Salir»), sale ya. Si no, se le guarda el sitio. */
  salir = ({ clave, conexion }: Sesion, aProposito: boolean): void => {
    this.salaService.desconectar(clave, conexion, aProposito);
  };
}
