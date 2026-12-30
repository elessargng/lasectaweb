import type { SalaLlegadaDto } from '../../dto/sala/SalaLlegadaDto';
import type { IdNarradorVirtual } from '../narradorVirtual/narradores';
import type { EntradasSala } from './EntradasSala';
import { esNovato, esVirtual, participanteNuevo, type Entrada } from './participante';
import { usuarioDe, type Persona } from './persona';

/** Quién es el que llega: un usuario con su cuenta o un invitado. */
const personaDe = ({ cuenta }: SalaLlegadaDto): Persona =>
  cuenta ? { tipo: 'usuario', usuarioId: cuenta.usuarioId, novato: esNovato(cuenta.partidasJugadas) } : { tipo: 'invitado' };

/** Si el que llega es la persona de una entrada: el mismo usuario, o los dos invitados. */
const esLaMisma = (persona: Persona, llegada: SalaLlegadaDto) =>
  llegada.cuenta ? usuarioDe(persona) === llegada.cuenta.usuarioId : persona.tipo === 'invitado';

/** Lo que cambia de una entrada con lo que trae quien llega. */
const deLaLlegada = (llegada: SalaLlegadaDto) => ({
  nombre: llegada.alias || llegada.nombreBase,
  persona: personaDe(llegada),
  avatar: llegada.avatarElegido ?? llegada.avatarPorDefecto,
});

/** La conexión nueva se queda con la entrada: mismo participante y papel. */
function retomar(entrada: Entrada, socketId: string, llegada: SalaLlegadaDto): void {
  if (entrada.expulsion) clearTimeout(entrada.expulsion);
  Object.assign(entrada, { expulsion: null, socketId, avatarPorDefecto: llegada.avatarPorDefecto });
  Object.assign(entrada.participante, deLaLlegada(llegada));
}

/** La entrada de uno que llega de nuevas: visitante. */
function entradaNueva(llegada: SalaLlegadaDto, socketId: string, clave: string): Entrada {
  const participante = participanteNuevo({ ...deLaLlegada(llegada), rol: 'visitante' });
  const recuerdo = llegada.cuenta ? `u:${llegada.cuenta.usuarioId}` : `cliente:${clave}`;
  return { participante, nombreBase: llegada.nombreBase, avatarPorDefecto: llegada.avatarPorDefecto, socketId, expulsion: null, recuerdo };
}

/** El que llega: su conexión, el id de cliente de su navegador, lo que trae y si la conexión de una entrada sigue abierta. */
interface Llega {
  socketId: string;
  clienteId: string | null;
  llegada: SalaLlegadaDto;
  viva: (e: Entrada) => boolean;
}

/** Su clave en la sala, su id y, si su sitio lo tenía otra conexión viva de su misma cuenta, el socket que hay que expulsar. */
export interface Conectado {
  clave: string;
  id: string;
  expulsar: string | null;
}

/** Quién entra en la sala y con qué entrada: una nueva o la que ya tenía. */
export class LlegadasSala {
  constructor(private readonly entradas: EntradasSala) {}

  /**
   * Alguien se conecta.
   *
   * - Con cuenta: es una sola persona. Si ya está en la sala (otra pestaña, otro
   *   dispositivo o una reconexión), la conexión nueva retoma su sitio y su papel.
   * - Invitado: solo retoma su sitio si vuelve con el mismo id de cliente tras
   *   perder la conexión; si no, entra como uno nuevo.
   *
   * `conexionViva`: si una conexión sigue abierta; una entrada con una conexión muerta se puede recuperar.
   */
  conectar(socketId: string, clienteId: string | null, llegada: SalaLlegadaDto, conexionViva: (socketId: string) => boolean): Conectado {
    const viva = (e: Entrada) => e.socketId !== null && conexionViva(e.socketId);
    const llega = { socketId, clienteId, llegada, viva };
    return this.conSuCuenta(llega) ?? this.conSuNavegador(llega) ?? this.deNuevas(llega);
  }

  /** Con cuenta y ya en la sala: retoma su sitio. */
  private conSuCuenta({ socketId, llegada, viva }: Llega): Conectado | null {
    const suya = llegada.cuenta && this.entradas.conClave().find(([, e]) => esLaMisma(e.participante.persona, llegada));
    if (!suya) return null;
    const [clave, entrada] = suya;
    const expulsar = viva(entrada) ? entrada.socketId : null;
    retomar(entrada, socketId, llegada);
    return { clave, id: entrada.participante.id, expulsar };
  }

  /** Vuelve con el mismo id de cliente a su entrada, que se había quedado sin conexión. */
  private conSuNavegador({ socketId, clienteId, llegada, viva }: Llega): Conectado | null {
    const previa = clienteId ? this.entradas.de(clienteId) : undefined;
    if (!clienteId || !previa || viva(previa) || !esLaMisma(previa.participante.persona, llegada)) return null;
    retomar(previa, socketId, llegada);
    return { clave: clienteId, id: previa.participante.id, expulsar: null };
  }

  /**
   * Entra como uno nuevo. Si su id de cliente lo tiene otra conexión viva (pestaña
   * duplicada de un invitado), con otra clave; si lo ocupaba una entrada sin
   * conexión de otra persona, la sustituye.
   */
  private deNuevas({ socketId, clienteId, llegada, viva }: Llega): Conectado {
    const previa = clienteId ? this.entradas.de(clienteId) : undefined;
    const libre = !!previa && !viva(previa);
    if (previa && libre && previa.expulsion) clearTimeout(previa.expulsion);
    const clave = clienteId && (!previa || libre) ? clienteId : socketId;
    const entrada = entradaNueva(llegada, socketId, clave);
    this.entradas.poner(clave, entrada);
    return { clave, id: entrada.participante.id, expulsar: null };
  }

  /**
   * Si un invitado puede entrar con ese nombre: no, si ya lo usa otro. Si vuelve
   * a su propia entrada (mismo id de cliente) tras perder la conexión, siempre.
   */
  nombreLibreParaInvitado(nombre: string, clienteId: string | null, conexionViva: (socketId: string) => boolean): boolean {
    const propia = clienteId ? this.entradas.de(clienteId) : undefined;
    const sinConexion = !!propia && (propia.socketId === null || !conexionViva(propia.socketId));
    const vuelve = propia?.participante.persona.tipo === 'invitado' && sinConexion;
    return vuelve || !this.entradas.nombreUsado(nombre);
  }

  /**
   * Entra un narrador virtual: un participante narrador sin conexión (no es una
   * persona, no se desconecta). Sale al expulsarlo. Devuelve su id.
   */
  anadirVirtual(nombre: string, avatar: string, virtual: IdNarradorVirtual): string {
    const participante = participanteNuevo({ nombre, persona: { tipo: 'virtual', narrador: virtual }, avatar, rol: 'narrador' });
    const clave = `virtual:${participante.id}`;
    this.entradas.poner(clave, { participante, nombreBase: nombre, avatarPorDefecto: avatar, socketId: null, expulsion: null, recuerdo: clave });
    return participante.id;
  }

  /** Otro narrador virtual toma el relevo del que hay: el mismo participante, con su nombre y su avatar. */
  relevarVirtual(participanteId: string, nombre: string, avatar: string, virtual: IdNarradorVirtual): void {
    const entrada = this.entradas.porId(participanteId);
    if (!entrada || !esVirtual(entrada)) return;
    Object.assign(entrada, { nombreBase: nombre, avatarPorDefecto: avatar });
    Object.assign(entrada.participante, { nombre, avatar, persona: { tipo: 'virtual', narrador: virtual } });
  }
}
