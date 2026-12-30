import type { RespuestaAccion } from '../../models/narradorVirtual/puertos';
import type { SalaCompartida } from './SalaCompartida';
import { VideoDeLaSala, VideollamadaError, type PaseVideo } from './VideoDeLaSala';

export type { PaseVideo };

/**
 * La videollamada de la sala: da el pase para entrar a quien puede. Quién se ve y se
 * oye, y tener el servidor de vídeo al día con la sala, es cosa de VideoDeLaSala.
 * Sin servidor de vídeo configurado, la sala funciona igual, sin cámaras ni micrófonos.
 */
export class VideollamadaService {
  private readonly video: VideoDeLaSala | null;
  private readonly sala: SalaCompartida;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.sala = sala;
    const video = (this.video = sala.deps.video ? new VideoDeLaSala(sala.deps.video, sala) : null);
    if (!video) return;
    // El servidor de vídeo, al día con la sala cada vez que se manda; y sus salas, cerradas con ella
    sala.difusion.antesDeDifundir(() => video.sincronizar());
    sala.alCerrarse(() => video.cerrar());
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.sala.juego.sala.participantes.participanteDe(clave)?.id ?? null;
  }

  /** El pase a la videollamada: la plaza («principal») o su conversación privada. */
  async pase(yoId: string, cual: string): Promise<RespuestaAccion & Partial<PaseVideo>> {
    if (!this.video) return { ok: false, error: 'Esta sala no tiene videollamada.' };
    try {
      return { ok: true, ...(await this.video.pase(yoId, cual)) };
    } catch (e) {
      return { ok: false, error: e instanceof VideollamadaError ? e.message : 'No se ha podido conectar con el vídeo.' };
    }
  }
}
