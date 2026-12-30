import { randomUUID } from 'crypto';
import type { MensajeDespertar } from './despertar';
import type { Fase } from './tiposPartida';
import type { Diario } from './eventos';
import { delNarrador, HilosDespertar, type HiloDespertar } from './HilosDespertar';
import type { Jugador } from './Jugador';

export type { HiloDespertar };

/** Mensajes que se guardan en cada despertar (los más antiguos se descartan). */
export const SALA_MENSAJES_DESPERTAR_MAX = 300;

/** Un mensaje que se manda en un despertar (sin `eleccion`: una libre; sin `guiado`, no lo es). */
export type MensajeNuevo = Omit<MensajeDespertar, 'id' | 'hora' | 'fase' | 'eleccion' | 'guiado' | 'porOtros'> &
  Partial<Pick<MensajeDespertar, 'eleccion' | 'guiado' | 'porOtros'>>;

/** Lo que se apunta en el diario de un mensaje de un despertar (los jugadores, por su asiento). */
const apunteDe = (diario: Diario, jugadorId: string, mensaje: MensajeNuevo): Parameters<Diario['anotar']>[0] => ({
  tipo: 'despertar',
  asiento: diario.asiento(jugadorId),
  delNarrador: mensaje.autor === 'narrador',
  ...{ ficha: mensaje.ficha, tarjeta: mensaje.tarjeta, personajes: mensaje.personajes },
  ...{ texto: mensaje.texto, alineamiento: mensaje.alineamiento },
  jugadores: mensaje.jugadores.map((id) => diario.asiento(id)),
  eleccion: mensaje.eleccion?.cantidad ?? null,
});

/**
 * Los despertares de la noche: lo que se dicen el narrador y el jugador de un
 * asiento (los que hay abiertos, en HilosDespertar). No comprueba permisos.
 */
export class Despertares {
  private readonly hilos: HilosDespertar;

  constructor(
    /** Los jugadores de la plaza como están ahora. */
    private readonly plaza: () => readonly Jugador[],
    /** La fase de la partida, para fechar los mensajes. */
    private readonly fase: () => Fase,
    private readonly diario: Diario,
  ) {
    this.hilos = new HilosDespertar(plaza);
  }

  /** Todos los despertares, en el orden en que se abrieron (copias). */
  despertares(): HiloDespertar[] {
    return this.hilos.alDia().map((h) => ({ ...h, mensajes: h.mensajes.map((m) => ({ ...m })) }));
  }

  hayDespertar(jugadorId: string): boolean {
    return !!this.hilos.de(jugadorId);
  }

  /**
   * El asiento con despertar de este participante, o null. Para el jugador, el
   * despertar empieza cuando el narrador le manda algo: hasta entonces, ni lo ve ni contesta.
   */
  asientoDespiertoDe(participanteId: string): string | null {
    return this.hilos.alDia().find((h) => h.ocupante === participanteId && delNarrador(h))?.jugador ?? null;
  }

  /** Abre el despertar de un asiento (si ya lo tiene, no hace nada). Devuelve el error, si lo hay. */
  despertar(jugadorId: string): string | null {
    const jugador = this.plaza().find((a) => a.id === jugadorId);
    if (jugador) this.hilos.abrir(jugador);
    return jugador ? null : 'Ese asiento ya no existe.';
  }

  /**
   * Lo último que el narrador ha mandado a un asiento lo mandó el despertar guiado
   * (ver MensajeDespertar.guiado).
   */
  respuestaGuiada(jugadorId: string): boolean {
    const mensajes = this.hilos.de(jugadorId)?.mensajes ?? [];
    return !![...mensajes].reverse().find((m) => m.autor === 'narrador')?.guiado;
  }

  /**
   * A lo último del despertar de un asiento le falta el «Entendido»: es del narrador
   * y no es un «Entendido» suyo (a lo que ha elegido el jugador). Sin despertar, no.
   */
  porEntender(jugadorId: string): boolean {
    const ultimo = this.hilos.de(jugadorId)?.mensajes.slice(-1)[0];
    return !!ultimo && ultimo.autor === 'narrador' && ultimo.ficha !== 'entendido';
  }

  /**
   * Guarda un mensaje en el despertar de un asiento y lo apunta en el diario. Sin
   * despertar, nada. No valida: lo hace quien lo llama.
   */
  enviar(jugadorId: string, mensaje: MensajeNuevo): void {
    this.hilos.podar();
    const hilo = this.hilos.de(jugadorId);
    if (!hilo) return;
    const { momento, numero } = this.fase();
    hilo.mensajes.push({ eleccion: null, guiado: false, porOtros: false, ...mensaje, id: randomUUID(), hora: Date.now(), fase: { momento, numero } });
    if (hilo.mensajes.length > SALA_MENSAJES_DESPERTAR_MAX) hilo.mensajes.shift();
    this.diario.anotar(apunteDe(this.diario, jugadorId, mensaje));
  }

  /**
   * Los asientos despertados esta noche por su habilidad (los despertares se cierran
   * al amanecer): a los que el narrador ha mandado algo que no es solo informarle de
   * otros (ver MensajeDespertar.porOtros), guiado o a mano.
   */
  despiertos(): string[] {
    return this.hilos.alDia().filter((h) => delNarrador(h, (m) => !m.porOtros)).map((h) => h.jugador);
  }

  /** Se acaban todos (al amanecer o en otra partida). */
  cerrarTodos(): void {
    this.hilos.cerrarTodos();
  }

  /** Una copia de los despertares abiertos, para volver a ellos (ver restaurar). */
  instantanea(): HiloDespertar[] {
    return this.hilos.instantanea();
  }

  /** Vuelven los despertares de una instantánea. */
  restaurar(hilos: readonly HiloDespertar[]): void {
    this.hilos.restaurar(hilos);
  }
}
