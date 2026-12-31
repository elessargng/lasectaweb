import type { BorradorDespertarDto } from '../../../dto/sala/BorradorDespertarDto';
import type { Sala } from '../../sala/Sala';
import { FICHAS_RESPUESTA_GUIADA, TARJETAS_DE_LOS_MALVADOS, type EleccionDespertar, type EnvioDespertar } from '../despertar';
import { errorDeEleccion } from '../DespertarGuiado';
import { componerMensaje } from '../mensajeDespertar';
import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'despertares' | 'fases' | 'guiado' | 'entregas' | 'guion'>;

/** Quién manda: el narrador a los de esos asientos (`virtual`: el narrador virtual), o un jugador en su despertar. */
type Remitente = { narrador: string[]; virtual: boolean } | { jugador: string };

type Mensaje = Exclude<ReturnType<typeof componerMensaje>, { error: string }>;

/** A quién le llega: lo que su habilidad le pide que elija, y si con este mensaje lo está eligiendo. */
interface Destino {
  jugadorId: string;
  pide: EleccionDespertar | null;
  eligiendo: boolean;
}

/** Cómo se manda algo del narrador: con una elección que se le pide, desde el despertar guiado, y si es por la habilidad de otros. */
interface ComoSeManda {
  eleccion?: EleccionDespertar;
  guiado?: boolean;
  porOtros?: boolean;
}

const CERRADO = 'Ese despertar ya no está abierto.';

/** Los mensajes de los despertares: lo que el narrador manda a los asientos y lo que contestan los jugadores. */
export class MensajesAlDespertar {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /**
   * Un mensaje en un despertar (ver componerMensaje). El narrador manda una ficha o
   * una tarjeta a los de esos asientos (a uno, en su despertar; a varios, de noche,
   * despertando a los que aún no lo están). El jugador, solo fichas al narrador, en
   * el suyo. Si su habilidad le ha pedido que elija (el despertar guiado), solo
   * contesta con a quiénes elige; por un asiento libre (cuenta como un jugador)
   * elige el narrador. Devuelve el error, si lo hay.
   */
  enviar(de: Remitente, borrador: BorradorDespertarDto): string | null {
    const narra = 'narrador' in de;
    const jugadorIds = narra ? de.narrador : [this.p.despertares.asientoDespiertoDe(de.jugador)].filter((id): id is string => !!id);
    if (!this.abiertos(jugadorIds)) return CERRADO;
    const mensaje = this.componer(borrador, narra);
    return 'error' in mensaje ? mensaje.error : this.mandar(de, jugadorIds, mensaje);
  }

  /**
   * El despertar guiado, revisado: el narrador manda lo que ha decidido (una de las
   * opciones, o cambiada) al de una fila que había que revisar. Devuelve el error, si lo hay.
   */
  resolverHabilidad(personajeId: string, borrador: BorradorDespertarDto): string | null {
    const mensaje = this.componer(borrador, true);
    return 'error' in mensaje ? mensaje.error : this.p.guiado.resolver(personajeId, mensaje);
  }

  /** El Imp se ha elegido a sí mismo: el nuevo es el de ese asiento. Devuelve el error, si lo hay. */
  elegirNuevoImp(jugadorId: string): string | null {
    return this.sala.plaza.jugador(jugadorId) ? this.p.guiado.elegirNuevoImp(jugadorId) : 'Ese asiento ya no existe.';
  }

  /**
   * Manda algo del narrador a un asiento despierto; con «Tú eres», su ficha pasa a ser
   * la que se le dice. La información de los malvados (guiada o a mano) no es por su habilidad.
   */
  delNarrador(jugadorId: string, envio: EnvioDespertar, como: ComoSeManda = {}): void {
    const { eleccion, guiado = false, porOtros = !!envio.tarjeta && TARJETAS_DE_LOS_MALVADOS.includes(envio.tarjeta) } = como;
    this.p.despertares.enviar(jugadorId, { ...envio, autor: 'narrador', guiado, porOtros, ...(eleccion ? { eleccion } : {}) });
    if (envio.tarjeta === 'tuEres') this.p.entregas.comunicarFicha(jugadorId, envio.personajes, envio.alineamiento);
  }

  /** El mensaje de un despertar, limpio (ver componerMensaje); con tarjetas, si lo manda el narrador. */
  private componer(borrador: BorradorDespertarDto, conTarjetas: boolean) {
    return componerMensaje(borrador, conTarjetas, { hayAsiento: (id) => !!this.sala.plaza.jugador(id), personaje: (id) => this.p.guion.personaje(id) });
  }

  /** A uno solo, en su despertar; a varios, también a los que aún no están despiertos (de noche). */
  private abiertos(jugadorIds: string[]): boolean {
    if (!jugadorIds.length || jugadorIds.some((id) => !this.sala.plaza.jugador(id))) return false;
    const despiertaMas = jugadorIds.length > 1 && this.p.fases.actual().momento === 'noche';
    return despiertaMas || jugadorIds.every((id) => this.p.despertares.hayDespertar(id));
  }

  private mandar(de: Remitente, jugadorIds: string[], mensaje: Mensaje): string | null {
    const narra = 'narrador' in de;
    const destinos = jugadorIds.map((id) => this.destino(id, narra, mensaje));
    const error = destinos.map((d) => this.errorDe(d, narra, mensaje)).find((e) => !!e);
    if (error) return error;
    for (const d of destinos) this.entregar(d, de, mensaje);
    return null;
  }

  private destino(jugadorId: string, narra: boolean, mensaje: Mensaje): Destino {
    const libre = !this.sala.plaza.jugadores().find((a) => a.id === jugadorId)?.participanteId;
    const pide = !narra || libre ? this.p.guiado.eleccionPendiente(jugadorId) : null;
    return { jugadorId, pide, eligiendo: !!pide && (!narra || mensaje.ficha === 'jugador') };
  }

  /** A lo demás del despertar guiado, el jugador solo contesta «Entendido» o con un texto. */
  private errorDe({ jugadorId, pide, eligiendo }: Destino, narra: boolean, mensaje: Mensaje): string | null {
    const error = pide && eligiendo ? errorDeEleccion(pide, mensaje, jugadorId) : null;
    if (error) return error;
    const soloEntendido = !narra && !pide && this.p.despertares.respuestaGuiada(jugadorId);
    const vale = !!mensaje.ficha && FICHAS_RESPUESTA_GUIADA.includes(mensaje.ficha);
    return soloEntendido && !vale ? 'Contesta «Entendido» o escribe un mensaje al narrador.' : null;
  }

  /**
   * Lo que escribe el narrador virtual en un despertar guiado (que diga «Entendido») lo
   * sigue siendo: el jugador sigue contestando solo «Entendido» o un texto. Entendido lo
   * anterior (lo dice el jugador, o el narrador a lo que eligió), le llega lo siguiente de su cola.
   */
  private entregar({ jugadorId, eligiendo }: Destino, de: Remitente, mensaje: Mensaje): void {
    const { despertares, guiado } = this.p;
    if (!despertares.hayDespertar(jugadorId)) despertares.despertar(jugadorId);
    if ('narrador' in de) this.delNarrador(jugadorId, mensaje, { guiado: de.virtual && despertares.respuestaGuiada(jugadorId) });
    else despertares.enviar(jugadorId, { ...mensaje, autor: jugadorId });
    if (eligiendo) guiado.alElegir(jugadorId, mensaje.jugadores);
    if (mensaje.ficha === 'entendido') guiado.alEntender(jugadorId);
  }
}
