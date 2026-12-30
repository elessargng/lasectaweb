import { randomUUID } from 'crypto';
import type { BorradorFichaDto } from '../../../dto/sala/BorradorFichaDto';
import { NUM_FAROLES } from '../alineamiento';
import type { MensajeDespertar } from '../despertar';
import type { FichaEnviada } from '../Entregas';
import { componerGrimorio } from '../grimorioEnviado';
import type { Jugador } from '../Jugador';
import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'plaza' | 'entregas' | 'faroles' | 'guion' | 'grimorio' | 'despertares'>;

/** Los grimorios que se envían a un asiento (el Espía, la Viuda) y los faroles que un jugador copia de lo que se le enseña. */
export class GrimoriosEnviados {
  constructor(private readonly p: Piezas) {}

  /** Envía a quien se sienta en un asiento el grimorio tal como está, con los faroles del demonio (el Espía); a un asiento libre, nada. */
  deLaPlaza(jugadorId: string): void {
    const plaza = this.p.plaza();
    if (!plaza.find((a) => a.id === jugadorId)?.participanteId) return;
    const faroles = this.p.faroles.faroles().filter((id): id is string => !!id);
    this.p.entregas.enviarGrimorio(jugadorId, plaza.map((a) => this.fichaDe(a)), faroles);
  }

  /**
   * Envía un grimorio (el Espía, la Viuda) a quien se sienta en un asiento: una copia
   * del de la partida que el narrador puede haber cambiado (ver componerGrimorio).
   * Devuelve el error, si lo hay.
   */
  enviar(jugadorId: string, fichas: readonly BorradorFichaDto[], faroles: readonly string[]): string | null {
    const destino = this.p.plaza().find((a) => a.id === jugadorId);
    if (!destino) return 'Ese asiento ya no existe.';
    if (!destino.participanteId) return 'En ese asiento no hay nadie a quien enviárselo.';
    const grimorio = componerGrimorio(fichas, faroles, this.loQueHay());
    if ('error' in grimorio) return grimorio.error;
    this.p.entregas.enviarGrimorio(jugadorId, grimorio.fichas, grimorio.faroles);
    return null;
  }

  /**
   * El jugador despierto de ese participante copia en sus faroles los personajes
   * que el narrador le ha enseñado con «Estos personajes no están en juego» (los
   * de esa tarjeta, que tiene que estar en su despertar). Devuelve el error, si lo hay.
   */
  copiarFaroles(participanteId: string, personajes: readonly string[]): string | null {
    const jugadorId = this.p.despertares.asientoDespiertoDe(participanteId);
    if (!jugadorId) return 'No tienes ningún despertar abierto.';
    if (!this.ensenados(jugadorId, personajes)) return 'El narrador no te ha enseñado esos personajes.';
    this.p.faroles.copiarFaroles(jugadorId, personajes.slice(0, NUM_FAROLES));
    return null;
  }

  private fichaDe(a: Jugador): FichaEnviada {
    const recordatorios = a.recordatorios.map((r) => ({ ...r, id: randomUUID() }));
    return { jugadorId: a.id, personaje: a.personaje, alineamiento: a.alineamiento, muerto: a.muerto, recordatorios };
  }

  private loQueHay(): Parameters<typeof componerGrimorio>[2] {
    return {
      hayAsiento: (id) => this.p.plaza().some((a) => a.id === id),
      personaje: (id) => this.p.guion.personaje(id),
      iconoDeRecordatorio: (icono) => this.p.grimorio.recordatorios.iconoDeRecordatorio(icono),
    };
  }

  /** El narrador le ha enseñado justo esos personajes, en ese orden. */
  private ensenados(jugadorId: string, personajes: readonly string[]): boolean {
    const iguales = (m: MensajeDespertar) => m.personajes.length === personajes.length && m.personajes.every((id, i) => id === personajes[i]);
    const mismos = (m: MensajeDespertar) => m.autor === 'narrador' && m.tarjeta === 'noEnJuego' && iguales(m);
    const hilo = this.p.despertares.despertares().find((d) => d.jugador === jugadorId);
    return !!hilo?.mensajes.some(mismos);
  }
}
