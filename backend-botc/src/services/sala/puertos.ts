/**
 * Lo que la sala de juego necesita de fuera, como interfaces: se le inyecta al
 * montarla (las de verdad, en dependenciasSala.ts) y en los tests se le dan unas falsas. Así la sala no sabe
 * de sockets, de disco ni de bases de datos.
 */
import type { IChatRepository } from '../../interfaces/repositories/sala/IChatRepository';
import type { IBolsasRecientesRepository } from '../../interfaces/repositories/sala/IBolsasRecientesRepository';
import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import type { GuionPredeterminado } from '../../models/catalogo/GuionPredeterminado';
import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import type { MensajeChatDto } from '../../dto/chat/MensajeChatDto';
import type { SusurroDto } from '../../dto/chat/SusurroDto';
import type { SalaDto } from '../../dto/sala/SalaDto';
import type { RegistroPartida } from '../../models/partida/proyecciones/resumenPartida';
import type { Azar } from '../../models/partida/azar';
import type { CambioSinHecho } from '../../models/partida/Historia';
import type { Ajustes } from '../../models/partida/Configuracion';
import type { InstantaneaPartida } from '../../models/partida/Partida';
import type { RegistroGuardado } from '../../models/partida/Registro';
import type { NarradorVirtualGuardado } from '../../models/narradorVirtual/NarradorVirtualGuardado';
import type { Temporizador } from '../../models/narradorVirtual/puertos';
import type { INarradorIARepository } from '../../interfaces/repositories/narrador/INarradorIARepository';
import type { IPartidaEnCursoRepository } from '../../interfaces/repositories/sala/IPartidaEnCursoRepository';
import type { IVideollamadaRepository } from '../../interfaces/repositories/sala/IVideollamadaRepository';
import type { IImagenBibliotecaRepository } from '../../interfaces/repositories/sala/IImagenBibliotecaRepository';

/**
 * Los guiones de la sala (lo implementa ResolutorGuiones). Si el guion no vale,
 * rechaza con un GuionInvalidoError.
 */
export interface ServicioGuiones {
  /** Los que se pueden elegir sin cargar un archivo. */
  predeterminados(): GuionPredeterminado[];
  guionPredeterminado(id: string): Promise<GuionResueltoDto>;
  importar(contenido: unknown, nombreArchivo?: string): Promise<GuionResueltoDto>;
}

/** Por qué se saca a alguien de la sala: entra con su cuenta desde otro sitio, o lo expulsa un narrador. */
export type MotivoExpulsion = 'otraConexion' | 'narrador';

/**
 * Cómo le llega a cada uno lo que pasa en la sala. Hoy, por socket.io (ver
 * controllers/rutas/DifusorSocketIo); con otra tecnología, basta con otra implementación.
 * Las conexiones son las de Participantes (un id opaco para la sala). Todo llega ya
 * montado (los Dto, ver VistaPartida y VistaChat): el difusor solo lo manda.
 */
export interface DifusorSala {
  /** La sala ha cambiado: a cada conexión, lo que le toca ver. */
  estado(estados: { conexion: string; estado: SalaDto }[]): void;
  /** El guion, aparte del estado porque es grande: a todos cuando cambia, o a una conexión al entrar. */
  guion(guion: GuionResueltoDto | null, conexion?: string): void;
  /** Los mensajes que puede leer quien está en esa conexión. */
  historial(conexion: string, mensajes: MensajeChatDto[]): void;
  /** Lo que dice el narrador virtual, para que lo oigan todos. */
  voz(texto: string): void;
  /** Un mensaje de texto, a las conexiones de quienes pueden leerlo. */
  mensaje(mensaje: MensajeChatDto, conexiones: string[]): void;
  /** Las ondas de un susurro entre jugadores, a todos. */
  susurro(susurro: SusurroDto): void;
  /** Avisa a una conexión de que se la saca de la sala y la cierra. */
  expulsar(conexion: string, motivo: MotivoExpulsion): void;
  /** Si una conexión sigue abierta. */
  sigueAbierta(conexion: string): boolean;
}

/** Las skins de la sala de juego (CatalogoSkins): si una está publicada y la de temporada de hoy. */
export interface ServicioSkins {
  publicada(id: string): Promise<{ id: string } | null>;
  /** La de temporada que toca hoy, si hay: con ella se estrena cada sala. Sin esto, ninguna. */
  deTemporada?(): Promise<{ id: string } | null>;
}

/** Lo que necesita la sala de juego (SalaCompartida). */
export interface DependenciasSala {
  /** Los guiones (los de por defecto y los que se importan). */
  guiones: ServicioGuiones;
  /** Las imágenes de la Biblioteca (para elegir un fondo de la sala). */
  imagenesBiblioteca: IImagenBibliotecaRepository;
  /** Dónde se guardan los avatares y los fondos que se suben a la sala. */
  imagenes: IImagenRepository;
  /** Las skins publicadas (para la que pone el narrador); sin esto, no se puede poner ninguna. */
  skins?: ServicioSkins;
  /** Dónde se guardan los mensajes de texto de la sala. */
  mensajes: IChatRepository;
  /** El servidor de vídeo (cámaras y micrófonos), o null si no está configurado. */
  video: IVideollamadaRepository | null;
  /** El avatar de la web de un usuario; sin esto, o si no tiene, ninguno. */
  avatarDe?: (userId: string) => Promise<string | null>;
  /** Dónde se guarda cada partida al terminar (las estadísticas); sin esto, no se guarda. */
  guardarPartida?: (registro: RegistroPartida) => Promise<void>;
  /** Cuántas partidas ha jugado alguien (para el pulpito de novato); sin esto, nadie lo es. */
  contarPartidas?: (userId: string) => Promise<number>;
  /** El azar de la sala (services/sala/azarSeguro; en los tests, con semilla): el reparto, la bolsa, el narrador virtual… */
  azar: Azar;
  /** El guardarraíl del diario (config/historia): qué pasa si algo cambia la partida sin apuntarlo. Si no se dice, falla. */
  cambioSinHecho?: CambioSinHecho;
  /** El reloj del narrador virtual (en los tests, uno que no espera); si no, el de verdad. */
  relojNarradorVirtual?: Temporizador;
  /**
   * Para Jarvis: el modelo de IA con el que decide para cada usuario (en los tests,
   * uno falso), o null si no tiene. Sin esto, no hay Jarvis.
   */
  modelosIA?: (userId: string) => Promise<INarradorIARepository | null>;
  /** Las bolsas del narrador virtual en las últimas partidas de cada usuario; sin esto, no se tienen en cuenta. */
  bolsasRecientes?: IBolsasRecientesRepository;
  /** Dónde se guarda la partida en curso para recuperarla tras un reinicio; sin esto, se pierde al reiniciar. */
  partidaEnCurso?: IPartidaEnCursoRepository;
}

/** La versión de lo que se guarda de la partida en curso: si cambia su forma, se sube y lo de antes se descarta. */
export const VERSION_PARTIDA_GUARDADA = 1;

/**
 * La sala tal como se guarda para recuperarla tras un reinicio (ver
 * GuardadoSala.recuperar): la partida y su diario, los asientos con la cuenta de quien
 * se sentaba, quién narraba, los ajustes y el narrador virtual. Quien no tiene
 * cuenta no se puede reconocer al volver: pierde su sitio.
 */
export interface PartidaGuardada {
  asientos: { id: string; userId: string | null }[];
  /** Las cuentas de quienes narraban. */
  narradores: string[];
  partida: InstantaneaPartida;
  diario: RegistroGuardado;
  ajustes: Ajustes;
  privados: boolean;
  narradorVirtual: NarradorVirtualGuardado | null;
}
