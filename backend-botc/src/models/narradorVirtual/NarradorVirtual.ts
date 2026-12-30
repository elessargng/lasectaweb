import { JUGADORES_NARRADOR_VIRTUAL, NARRADORES_VIRTUALES, type EtapaNarradorVirtual, type IdNarradorVirtual } from './narradores';
import type { TurnoNominacion } from '../partida/tiposPartida';
import type { Partida } from '../partida/Partida';
import type { Sala } from '../sala/Sala';

/** Lo que lleva el narrador virtual de la partida: quién es, por dónde va y lo que recuerda del día. */
export interface EstadoNarradorVirtual {
  id: IdNarradorVirtual;
  /** Su participante (con `rol: 'narrador'` y persona virtual). */
  participante: string;
  /** Quien lo añadió: el único que puede quitarlo. */
  creador: string;
  /** El guion que lleva: un predeterminado (su id) o el de la sala (GUION_DE_LA_SALA). */
  guion: string;
  jugadores: number;
  etapa: EtapaNarradorVirtual;
  /** Lo último que ha dicho (se oye con la voz y sale escrito junto a su cuadro). */
  frase: string | null;
  /** En una nominación, quién tiene la palabra (acusación, defensa, votación); null sin nominación. */
  turno: TurnoNominacion | null;
  /** Los jugadores listos para pasar a la noche (quien ya ha nominado lo está siempre). */
  listos: string[];
}

/** Lo que se elige al añadir un narrador virtual. */
export interface OpcionesNarradorVirtual {
  narrador: IdNarradorVirtual;
  /** Un predeterminado (su id) o el de la sala (GUION_DE_LA_SALA); si lo sabe narrar, ver guionNarrable. */
  guion: string;
  jugadores: number;
}

/**
 * Lo que se pide al añadir un narrador virtual, si vale: uno que ya se puede elegir
 * (NARRADORES_VIRTUALES) y los jugadores que admite el narrador virtual
 * (JUGADORES_NARRADOR_VIRTUAL). Si sabe narrar el guion con ellos se mira al
 * tenerlo (ver guionNarrable). Si no, el error.
 */
export function opcionesNarradorVirtual(pedido: { narrador: string; guion: string; jugadores: number }): { error: string } | OpcionesNarradorVirtual {
  const { narrador, guion, jugadores } = pedido;
  const elegido = NARRADORES_VIRTUALES.find((n) => n.id === narrador && n.disponible);
  if (!elegido) return { error: 'Ese narrador virtual aún no está disponible.' };
  const { min, max } = JUGADORES_NARRADOR_VIRTUAL;
  if (!Number.isInteger(jugadores) || jugadores < min || jugadores > max) return { error: `Tiene que haber de ${min} a ${max} jugadores.` };
  return { narrador: elegido.id, guion, jugadores };
}

/**
 * El narrador virtual de la sala: su participante es uno más de la sala (ver
 * Participantes.anadirVirtual) y lo que lleva de la partida (su etapa, su frase,
 * quién está listo…) lo guarda él, en memoria como la sala. Al irse, la palabra y
 * los privados vuelven a ser de todos. No comprueba permisos.
 */
export class NarradorVirtual {
  private estado: EstadoNarradorVirtual | null = null;

  constructor(
    private readonly sala: Sala,
    private readonly partida: Partida,
  ) {}

  /** El narrador virtual de la sala, si lo hay (y su participante sigue en ella): una copia. */
  actual(): EstadoNarradorVirtual | null {
    const narrador = this.estado;
    return narrador && this.sala.participantes.buscar(narrador.participante) ? { ...narrador } : null;
  }

  /** Entra un narrador virtual y se guarda quién lo añadió. Devuelve su participante. */
  anadir(datos: Pick<EstadoNarradorVirtual, 'id' | 'creador' | 'guion' | 'jugadores'>, nombre: string, avatar: string): string {
    const participante = this.sala.participantes.llegadas.anadirVirtual(nombre, avatar, datos.id);
    this.estado = {
      ...datos,
      participante,
      etapa: 'esperandoJugadores',
      frase: null,
      turno: null,
      listos: [],
    };
    return participante;
  }

  /** Cambia lo que lleva de la partida (su etapa, su frase, el día…); sin narrador, nada. */
  actualizar(cambios: Partial<Omit<EstadoNarradorVirtual, 'id' | 'participante' | 'creador' | 'guion' | 'jugadores'>>): void {
    if (this.estado) this.estado = { ...this.estado, ...cambios };
  }

  /** Otro narrador virtual sigue la partida del que hay (Jarvis deja a «Tonto y tú»): con su id, su nombre y su avatar. */
  relevar(id: EstadoNarradorVirtual['id'], nombre: string, avatar: string): void {
    const narrador = this.estado;
    if (!narrador) return;
    this.estado = { ...narrador, id };
    this.sala.participantes.llegadas.relevarVirtual(narrador.participante, nombre, avatar, id);
  }

  /** Quien lo añadió es ahora este participante (vuelve a la sala tras un reinicio con la misma cuenta). */
  cambiarCreador(participanteId: string): void {
    if (this.estado) this.estado = { ...this.estado, creador: participanteId };
  }

  /**
   * Lo que cambia él en la partida sin pasar por un caso de uso (apuntar una
   * declaración, cerrar las del Patoso…): un paso de la historia, a su nombre.
   */
  paso<T>(uso: string, hacer: () => T): T {
    return this.partida.historia.hacer(this.estado?.participante ?? 'sistema', uso, hacer);
  }

  /** Se va (su participante sale de la sala): la palabra y los privados vuelven a ser de todos. */
  quitar(): void {
    const narrador = this.estado;
    if (narrador) this.sala.participantes.salidas.expulsar(narrador.participante);
    this.paso('narradorVirtual:quitar', () => {
      this.partida.nominaciones.darPalabra(null);
      this.partida.configuracion.permitirPrivados(true);
    });
    this.estado = null;
  }
}
