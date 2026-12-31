import { permisosEnConversacion, permisosEnMesa, type PermisosVideo } from '../../models/sala/video';
import type { IVideollamadaRepository } from '../../interfaces/repositories/sala/IVideollamadaRepository';
import type { SalaCompartida } from './SalaCompartida';
import { VideollamadaModel } from '../../models/sala/VideollamadaModel';
import { SALA_PRINCIPAL, SalasDeVideo } from './SalasDeVideo';
import { SincroniaDeVideo } from './SincroniaDeVideo';

export { SALA_PRINCIPAL, SalasDeVideo } from './SalasDeVideo';

/** No se puede entrar en esa sala de vídeo (el mensaje es para quien lo intenta). */
export class VideollamadaError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'VideollamadaError';
  }
}

/** Un pase para el navegador: a qué servidor conectarse y con qué token. */
export interface PaseVideo {
  url: string;
  token: string;
}

/**
 * Quién se ve y se oye en la sala.
 *
 * - En la mesa (sala principal) todos ven y oyen; emiten los jugadores y los
 *   narradores. De noche, nadie emite cámara (solo voz).
 * - Quien está en una conversación privada no emite en la mesa: su cámara y su
 *   voz solo llegan a los de su conversación (que tiene su propia sala de vídeo,
 *   con cámara también de noche). Los visitantes que la escuchan no emiten.
 *   Si el narrador no oculta las cámaras de las conversaciones (Preferencias >
 *   Partida), sus miembros siguen emitiendo la cámara en la mesa, sin la voz.
 *
 * Firma los pases (solo a quien está en la sala o en la conversación) y, cada vez
 * que cambia la sala, ajusta los permisos de quien ya está dentro y saca a quien
 * ya no debe estar. No sabe de LiveKit: usa un IVideollamadaRepository.
 */
export class VideoDeLaSala {
  private readonly video: VideollamadaModel;
  private readonly salas: SalasDeVideo;
  private readonly sincronia: SincroniaDeVideo;

  constructor(
    video: IVideollamadaRepository,
    private readonly sala: Pick<SalaCompartida, 'nombre' | 'juego' | 'conversaciones'>,
  ) {
    this.video = new VideollamadaModel(video);
    this.salas = new SalasDeVideo(sala.nombre);
    this.sincronia = new SincroniaDeVideo(this.video, this.salas, sala);
  }

  /** Al cerrarse la sala de juego: se cierran sus salas de vídeo (la de la plaza y las de las conversaciones). */
  async cerrar(): Promise<void> {
    const abiertas = [this.salas.plaza, ...this.sincronia.conversacionesAbiertas().map((id) => this.salas.deConversacion(id))];
    await Promise.allSettled(abiertas.map((sala) => this.video.cerrarSala(sala)));
  }

  private permisosEnMesa(id: string): PermisosVideo {
    return permisosEnMesa(this.sala.juego, id, this.sala.conversaciones.deParticipante(id));
  }

  /** Sus permisos en la conversación en la que está: los miembros hablan y se ven; los oyentes (visitantes) solo escuchan y miran. */
  private permisosEnSuConversacion(id: string, cual: string): PermisosVideo {
    const conversacion = this.sala.conversaciones.deParticipante(id);
    if (!conversacion || conversacion.id !== cual) throw new VideollamadaError('No estás en esa conversación.');
    return permisosEnConversacion(this.sala.juego, id, conversacion.miembros.includes(id));
  }

  /**
   * El pase para entrar en la mesa («principal») o en una conversación (su id).
   * Lanza VideollamadaError si no puede.
   */
  async pase(participanteId: string, cual: string): Promise<PaseVideo> {
    const p = this.sala.juego.sala.participantes.buscar(participanteId);
    if (!p) throw new VideollamadaError('Ya no estás en la sala.');
    const enLaPlaza = cual === SALA_PRINCIPAL;
    const permisos = enLaPlaza ? this.permisosEnMesa(p.id) : this.permisosEnSuConversacion(p.id, cual);
    const sala = enLaPlaza ? this.salas.plaza : this.salas.deConversacion(cual);
    const token = await this.video.pase({ sala, identidad: p.id, nombre: p.nombre, permisos });
    return { url: this.video.urlPublica, token };
  }

  /** Pone el servidor de vídeo al día con la sala (ver SincroniaDeVideo). */
  sincronizar(): void {
    this.sincronia.sincronizar();
  }
}
