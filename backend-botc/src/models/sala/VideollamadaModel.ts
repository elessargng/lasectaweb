import type { PermisosVideo } from './video';
import type { PeticionPaseVideoDto } from '../../dto/sala/PeticionPaseVideoDto';
import type { IVideollamadaRepository } from '../../interfaces/repositories/sala/IVideollamadaRepository';

/** El servidor de vídeo de la sala (quién se ve y se oye, en video.ts y en VideollamadaService). */
export class VideollamadaModel {
  constructor(private readonly video: IVideollamadaRepository) {}

  /** A dónde se conectan los navegadores. */
  get urlPublica(): string {
    return this.video.urlPublica;
  }

  pase(peticion: PeticionPaseVideoDto): Promise<string> {
    return this.video.token(peticion);
  }

  cambiarPermisos(sala: string, identidad: string, permisos: PermisosVideo): Promise<void> {
    return this.video.cambiarPermisos(sala, identidad, permisos);
  }

  expulsar(sala: string, identidad: string): Promise<void> {
    return this.video.expulsar(sala, identidad);
  }

  cerrarSala(sala: string): Promise<void> {
    return this.video.cerrarSala(sala);
  }
}
