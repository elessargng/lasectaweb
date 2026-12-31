import type { DespertarEnCurso, HabilidadNoche } from './despertar';
import type { IdNarradorVirtual, NarradorVirtual } from './narradorVirtual';
import type { Configuracion, Distribucion, Fase, Nominacion, RegistroVotacion, Reloj, Revelacion, Senalamiento } from './partida';

/**
 * Un jugador de la plaza, lo juegue alguien o no (su silla está libre): su ficha,
 * su muerte, su voto y sus faroles. Su asiento es su posición en `EstadoSala.plaza`.
 */
export interface Jugador {
  id: string;
  /** id del participante que lo juega, o null si no lo juega nadie. */
  participanteId: string | null;
  /** Su ficha está muerta (lleva sudario). */
  muerto: boolean;
  /**
   * Muerta de noche, a falta de que el narrador lo anuncie (de día, al pulsar el
   * sudario): aún no cuenta como muerta. Solo la ven quienes ven el grimorio.
   */
  muertePendiente: boolean;
  /**
   * Muerta, ya ha gastado el único voto que le queda (se apaga su vela). Es
   * público: todos saben qué muertos pueden votar todavía. Al morir o revivir
   * vuelve a false.
   */
  votoGastado: boolean;
  /**
   * El personaje de su ficha (id del catálogo o del guion), o null si no tiene.
   * Solo lo ven los narradores y quien lo juega.
   */
  personaje: string | null;
  /**
   * Su alineamiento si el narrador lo ha cambiado; null: el de su tipo (aldeanos
   * y forasteros, buenos; esbirros y demonios, malvados; viajeros, sin decidir).
   */
  alineamiento: Alineamiento | null;
  /**
   * Las fichas recordatorio puestas junto a la suya, en el orden en que se
   * pusieron. Son del grimorio: las ven los narradores (y quien ve el grimorio),
   * no los jugadores, ni en su propia ficha.
   */
  recordatorios: Recordatorio[];
  /**
   * Los faroles que se ha puesto (o ha copiado de los del narrador): siempre 3
   * casillas, cada una un id de personaje o null. Los ven quien lo juega y quien
   * ve su personaje.
   */
  faroles: (string | null)[];
  /**
   * El farol que dice estar usando (uno de `faroles`), o null: el personaje por el
   * que se hace pasar. Lo ven los mismos que ven sus faroles (y el narrador).
   */
  farolEnUso: string | null;
}

export interface Participante {
  /** Identificador dentro de la sala (no es el id de usuario de la web). */
  id: string;
  nombre: string;
  persona: Persona;
  /** Su id de usuario de la web, si entró con su cuenta; si no, null. */
  usuarioId: string | null;
  /** Ruta del avatar que lleva (el de su cuenta, el elegido para la sala o el logo), o null. */
  avatar: string | null;
  rol: Rol;
  /** false mientras se espera a que vuelva tras perder la conexión. */
  conectado: boolean;
  /** Jugador con la mano levantada. Al dejar de ser jugador, vuelve a false. */
  manoLevantada: boolean;
  /**
   * Con la mano levantada, levanta las dos (la Banshee muerta con su «Has Ability»):
   * su voto cuenta doble. Siempre false con la mano bajada.
   */
  dosManos: boolean;
  /** La forma de su mano al levantarla; se conserva aunque la baje. */
  formaMano: FormaMano;
  /**
   * Cómo se ve su mano (su «skin»: ver SALA_ESTILOS_MANO). La elige cada uno y la ven
   * así todos; cada mano, con la de quien la levanta.
   */
  estiloMano: string;
  /** Ha quitado el sonido: no oye a los demás (los demás lo ven junto a su nombre). */
  sinSonido: boolean;
  /**
   * Un visitante puede pedir ver el grimorio del narrador: «solicitado» mientras
   * el narrador responde; «concedido», lo ve como él (todos los personajes) y ya
   * no lo pierde (tampoco si sale de la sala y vuelve) ni puede sentarse (lo ha
   * visto). Al cambiar de papel, al limpiar el grimorio (otra partida) o si un
   * narrador lo expulsa, vuelve a «ninguno».
   */
  accesoGrimorio: EstadoAccesoGrimorio;
  /** Ha pedido ser narrador (la sala ya tiene uno) y espera la respuesta. */
  pideNarrar: boolean;
}

/**
 * La calavera: el único jugador marcado para ser ejecutado y con cuántos votos se
 * le puso (desde una nominación ya votada), o null si se puso a mano.
 */
export interface VotosCalavera {
  jugadorId: string;
  votos: number | null;
}

/**
 * Una ficha del grimorio que el narrador envía al Espía o a la Viuda: lo que se
 * ve de ella (el narrador puede cambiarlo antes de enviarlo).
 */
export interface FichaEnviada {
  jugadorId: string;
  personaje: string | null;
  alineamiento: Alineamiento | null;
  muerto: boolean;
  recordatorios: Recordatorio[];
}

/**
 * Un grimorio enviado (el último) a un jugador: cuándo, sus fichas (en el orden de
 * la plaza) y los faroles del demonio (ids de personaje, hasta NUM_FAROLES).
 */
export interface GrimorioEnviado {
  hora: number;
  fichas: FichaEnviada[];
  faroles: string[];
}

/** Una conversación privada (voz y vídeo) entre dos o más jugadores o narradores. */
export interface Conversacion {
  id: string;
  /** ids de los que hablan en ella (jugadores y narradores). */
  miembros: string[];
  /**
   * ids de los visitantes que la escuchan (ni hablan ni se ven). A los jugadores
   * no se les manda: no saben que están.
   */
  oyentes: string[];
}

/** Una invitación a conversar, pendiente de que `para` la acepte o la rechace. */
export interface Invitacion {
  id: string;
  de: string;
  para: string;
  /**
   * Si es una petición para unirse a la conversación de `para`: su id. La ven
   * y la pueden aceptar todos sus miembros. Sin ella, `de` invita a `para`.
   */
  conversacion?: string;
}

/**
 * El reparto, ya calculado con los personajes que cambian la bolsa (el Barón, el
 * Kazali…): con la bolsa (el diálogo de la bolsa) y con lo que se cuenta en el
 * recuadro del reparto.
 */
export interface Reparto {
  /** Con lo que hay en la bolsa: lo que toca de cada tipo y lo que no cuadra. */
  bolsa: { ajustado: Distribucion; problemas: string[] };
  /** Lo que hay en juego (si ya hay personajes en la plaza) o, si no, la bolsa. */
  cuenta: {
    donde: 'bolsa' | 'juego';
    /** Cuántos hay de cada tipo (townsfolk, outsider, minion, demon, traveller). */
    cuentas: Record<string, number>;
    ajustado: Distribucion;
    /** Lo que no cuadra («Forasteros: 2; deberían ser 0 o 1»), con el reparto completo. */
    problemas: string[];
    /** La firma del reparto, para darlo por bueno a mano («7:5/0/1/1»). */
    firma: string;
    /** Hay que avisar: en la preparación, no cuadra y no se ha dado por bueno. */
    aviso: boolean;
  };
}

/** Lo que el servidor manda a cada cliente cada vez que cambia la sala. */
export interface EstadoSala {
  /** El narrador virtual, si lo hay. */
  narradorVirtual: NarradorVirtual | null;
  /**
   * Quien tiene la palabra en la plaza (el narrador virtual, al nominar): los demás
   * jugadores tienen el micrófono cerrado. null: hablan todos.
   */
  palabra: string | null;
  participantes: Participante[];
  /**
   * Los jugadores de la plaza, en orden: el asiento N es plaza[N-1], el primero a
   * las 12 y siguiendo como las agujas del reloj.
   */
  plaza: Jugador[];
  /** Quién lleva la calavera, o null. Para todos (en una votación secreta, sin los votos). */
  calavera: VotosCalavera | null;
  /**
   * Las notas del narrador sobre los jugadores (por id de jugador; sin nota, no
   * está). Son del grimorio: solo para los narradores y quien ve el grimorio.
   */
  notas: Record<string, string>;
  configuracion: Configuracion;
  nominacion: Nominacion | null;
  fase: Fase;
  /** El reparto de personajes de la partida, para todos. */
  distribucion: Distribucion;
  /** Los personajes metidos en la bolsa (ids); solo se manda a los narradores. */
  bolsa: string[];
  /**
   * Los faroles que el narrador ha preparado para el demonio (3 casillas, id de
   * personaje o null). Se mandan a los narradores y a los visitantes.
   */
  faroles: (string | null)[];
  /** Los NPCs de la partida (legendarios y lóricos, ids), en el orden en que se añadieron. Para todos. */
  npcs: string[];
  /** Lo que se sabe del reparto (ver Reparto); solo se manda a los narradores. */
  reparto: Reparto | null;
  /**
   * Con todos los personajes puestos, los que no van en la bolsa y probablemente
   * están en juego porque el reparto no cuadra (el Borracho, la Marioneta). Para
   * quien ve el grimorio.
   */
  probables: string[];
  /**
   * El narrador ha pedido silencio (con el Bibliotecario del Infierno en juego):
   * los jugadores no pueden emitir su micrófono, ni en la plaza ni en las
   * conversaciones. Para todos.
   */
  silencio: boolean;
  /**
   * El Voudon está vivo: solo votan él y los muertos (sin gastar su voto) y basta
   * con 1 voto. Para todos (es un viajero: público).
   */
  voudon: boolean;
  /** La Institutriz está viva: los jugadores solo conversan en privado con sus vecinos. Para todos. */
  institutriz: boolean;
  /** Las reglas del Bootlegger: las del guion o las que ha escrito el narrador. Para todos. */
  bootlegger: string[];
  /** El personaje bueno que el narrador ha nombrado con el Storm Catcher (id), o null. Para todos. */
  rolStormcatcher: string | null;
  /**
   * Con el Gardener: los personajes ya repartidos aún no se entregan (los jugadores
   * no ven ni el suyo) hasta que el narrador pulsa el Gardener. Para todos.
   */
  fichasRetenidas: boolean;
  /** Revelando el grimorio (final de la partida), o null. */
  revelacion: Revelacion | null;
  /**
   * Hora del servidor (ms) del último gong del narrador («¡regresad a la plaza!»),
   * o null. Al cambiar, suena y se ve el aviso. Para todos.
   */
  gong: number | null;
  /** El reloj del narrador (una cuenta atrás con un mensaje), o null. Para todos. */
  reloj: Reloj | null;
  /**
   * El señalamiento en curso (o ya congelado), o null. De día, para todos; de
   * noche, para los narradores, quien ve el grimorio y los jugadores que señalan.
   */
  senalamiento: Senalamiento | null;
  /** Hay videollamada (cámaras y micrófonos) en esta sala. */
  video: boolean;
  /** Las conversaciones privadas en curso (todos ven quién habla con quién, no qué). */
  conversaciones: Conversacion[];
  /** Las invitaciones a conversar que ha hecho o recibido quien recibe el mensaje. */
  invitaciones: Invitacion[];
  /** Hora del servidor (ms) al mandar el estado: el cliente la usa para la cuenta atrás. */
  ahora: number;
  /** Registro de nominaciones y votaciones (en orden); solo se manda a los narradores. */
  votaciones: RegistroVotacion[];
  /**
   * Fichas recordatorio (estrella) del orden de noche que los narradores han
   * quitado (false) o puesto (true) a mano, por id de personaje o 'esbirros' /
   * 'demonios'; las demás son las automáticas. Solo se manda a los narradores.
   */
  recordatoriosNoche: Record<string, boolean>;
  /**
   * Lo que deshace «Deshacer»: el caso de uso del último paso de la partida (ver
   * Historia), o null si no hay nada. Solo se manda a los narradores.
   */
  deshacer: string | null;
  /** Los despertares: todos, para los narradores; el de su asiento, para un jugador; ninguno, para los demás. */
  despertares: DespertarEnCurso[];
  /** El despertar guiado de cada fila del orden de noche (ver HabilidadNoche). Solo para los narradores. */
  habilidadesNoche: HabilidadNoche[];
  /**
   * El Imp se ha elegido a sí mismo: el narrador tiene que decir quién es el nuevo
   * (el asiento del que muere), o null. Solo para los narradores.
   */
  nuevoImp: string | null;
  /**
   * El grimorio que el narrador ha enviado (el último) a quien recibe el mensaje,
   * si está sentado en el asiento al que se envió (el Espía, la Viuda); si no, null.
   */
  grimorioRecibido: GrimorioEnviado | null;
  /** id del participante que recibe el mensaje. */
  yo: string;
  /** Lo que puede pedir ahora quien recibe el mensaje (los nombres de sus eventos). */
  acciones: string[];
}

/**
 * Una ficha recordatorio: de qué personaje es (su icono) y cuál de sus recordatorios.
 * Con texto propio, `personaje` es RECORDATORIO_TEXTO e `indice`, -1.
 */
export interface Recordatorio {
  id: string;
  personaje: string;
  /** Cuál de los recordatorios del personaje (su posición en la lista del guion). */
  indice: number;
  /** Su texto en el original (el cliente lo traduce si puede). */
  texto: string;
  /** Con texto propio, el icono del centro ('_secta', '_pluma', '_interrogante' o un personaje del guion). Sin él, el logo de La Secta. */
  icono?: string;
}

export type Alineamiento = 'bueno' | 'malvado';

export type EstadoAccesoGrimorio = 'ninguno' | 'solicitado' | 'concedido';

/** La forma de la mano que levanta: una forma de la sala o el id de un personaje del guion. */
export type FormaMano = string;

/** Quién es: un usuario de la web, un invitado o un narrador virtual. */
export type Persona =
  | {
      tipo: 'usuario';
      /** Su id de usuario de la web. */
      usuarioId: string;
      /** Ha jugado pocas partidas (lleva el pulpito junto al nombre). */
      novato: boolean;
    }
  | { tipo: 'invitado' }
  | { tipo: 'virtual'; narrador: IdNarradorVirtual };

/** Papel de cada participante en la sala de juego. */
export type Rol = 'narrador' | 'jugador' | 'visitante';

export type ResultadoAccion = { ok: true; valor?: string } | { ok: false; error: string };

/** Lo que contesta la sala al llenar la bolsa al azar: lo que ha salido y no va (con el tipo que falta) y los tipos que escasean. */
export type ResultadoBolsaAlAzar =
  | { ok: true; fuera: { personaje: string; falta: string }[]; escasos: string[] }
  | { ok: false; error: string };
