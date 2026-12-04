import { randomUUID } from 'crypto';
import { admiteFotos, puedeVerFoto } from '../../models/rituales/rituals';
import {
  comprobarCambioDeVisibilidad,
  comprobarCupoDeFotos,
  comprobarEventoConFotos,
  comprobarFotos,
  puedeBorrarFoto,
  repeticionDeLasFotos
} from '../../models/rituales/fotos';
import type { RitualDto } from '../../dto/rituales/RitualDto';
import type { RitualPhotoDto } from '../../dto/rituales/RitualPhotoDto';
import type { IRitualRepository } from '../../interfaces/repositories/rituales/IRitualRepository';
import type { IRitualPhotoRepository } from '../../interfaces/repositories/rituales/IRitualPhotoRepository';
import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import { ImagenDiscoRepository } from '@lasecta/backend-comun/repositories/disco/ImagenRepository';
import { RitualPhotoRepository } from '../../repositories/sqlite/rituales/RitualPhotoRepository';
import { RitualRepository } from '../../repositories/sqlite/rituales/RitualRepository';
import { UserRepository } from '../../repositories/sqlite/usuarios/UserRepository';
import type { IUserRepository } from '../../interfaces/repositories/usuarios/IUserRepository';
import { FotoRitualModel } from '../../models/rituales/FotoRitualModel';
import { RitualModel } from '../../models/rituales/RitualModel';
import { UserModel } from '../../models/usuarios/UserModel';
import { organiza } from '../../models/usuarios/roles';

/**
 * Las fotos de los eventos y de las partidas presenciales: las sube cualquier persona
 * registrada (antes, durante o después), cada una pública o privada (solo la ve quien
 * la subió). En una serie periódica, cada foto es de una repetición.
 */
export class FotosRitual {
  private readonly fotos: FotoRitualModel;
  private readonly rituales: RitualModel;
  private readonly usuarios: UserModel;

  constructor(
    imagenes: IImagenRepository = new ImagenDiscoRepository(),
    fotos: IRitualPhotoRepository = new RitualPhotoRepository(),
    rituales: IRitualRepository = new RitualRepository(),
    usuarios: IUserRepository = new UserRepository()
  ) {
    this.fotos = new FotoRitualModel(fotos, imagenes);
    this.rituales = new RitualModel(rituales);
    this.usuarios = new UserModel(usuarios);
  }

  /** A los eventos y partidas presenciales, las fotos que puede ver quien los pide (los demás rituales no llevan). */
  async adjuntar(rituals: RitualDto[], viewerId?: string): Promise<RitualDto[]> {
    const eventos = rituals.filter(admiteFotos);
    const porEvento = await this.fotos.deRituales(eventos.map((r) => r.id));
    for (const r of eventos) {
      const visibles = (porEvento.get(r.id) ?? []).filter((f) => puedeVerFoto(f, viewerId));
      r.photos = visibles.length > 0 ? visibles : undefined;
    }
    return rituals;
  }

  /**
   * Los eventos y partidas presenciales con fotos que puede ver quien la pide, del más
   * reciente al más antiguo (una serie, una vez: el cliente la reparte por repeticiones).
   */
  async lineaDeTiempo(viewerId?: string): Promise<RitualDto[]> {
    return (await this.adjuntar(await this.rituales.conFotos(), viewerId)).filter((r) => r.photos);
  }

  /**
   * Sube fotos a un evento o partida presencial (en una serie, a una de sus
   * repeticiones): se comprueban todas antes de guardar nada.
   */
  async subir(userId: string, ritualId: string, raw: unknown, rawOccurrence?: unknown): Promise<void> {
    const ritual = await this.rituales.buscar(ritualId);
    comprobarEventoConFotos(ritual);
    const occurrence = repeticionDeLasFotos(ritual, rawOccurrence);
    const nuevas = comprobarFotos(raw);
    comprobarCupoDeFotos(await this.fotos.subidasPor(ritualId, userId), nuevas.length);

    const ahora = new Date().toISOString();
    const guardadas: RitualPhotoDto[] = [];
    try {
      for (const f of nuevas) {
        guardadas.push({
          id: randomUUID(),
          src: this.fotos.guardarArchivo(ritualId, f.formato, f.datos),
          alt: f.alt,
          public: f.public,
          uploadedBy: userId,
          uploadedAt: ahora,
          occurrence
        });
      }
      await this.fotos.guardar(ritualId, guardadas);
    } catch (error) {
      // Que no queden en el disco las que no llegaron a la base de datos
      for (const f of guardadas) this.borrarArchivo(ritualId, f.src);
      console.error('[RITUALES] No se han podido guardar las fotos:', error);
      throw new Error('No se han podido guardar las fotos.');
    }
  }

  /** Quien subió una foto la hace pública o privada. */
  async cambiarVisibilidad(userId: string, ritualId: string, photoId: string, isPublic: unknown): Promise<void> {
    if (typeof isPublic !== 'boolean') throw new Error('Indica si la foto es pública o no.');
    const foto = await this.foto(ritualId, photoId, userId);
    comprobarCambioDeVisibilidad(foto, userId);
    await this.fotos.cambiarVisibilidad(photoId, isPublic);
  }

  /** Borra una foto: quien la subió, o un narrador o administrador. */
  async borrar(userId: string, ritualId: string, photoId: string): Promise<void> {
    const foto = await this.foto(ritualId, photoId, userId);
    if (!puedeBorrarFoto(foto, userId, await this.organiza(userId))) {
      throw new Error('Acceso denegado. Solo quien subió la foto (o un narrador) puede borrarla.');
    }
    await this.fotos.borrar(photoId);
    this.borrarArchivo(ritualId, foto.src);
  }

  /** Al borrar un evento: sus fotos, del disco (de la base de datos se van con él). */
  async borrarDelRitual(ritualId: string): Promise<void> {
    for (const foto of (await this.fotos.deRituales([ritualId])).get(ritualId) ?? []) {
      this.borrarArchivo(ritualId, foto.src);
    }
  }

  /** La foto de ese evento, si quien la pide puede verla (si no, como si no existiera). */
  private async foto(ritualId: string, photoId: string, userId: string): Promise<RitualPhotoDto> {
    const foto = await this.fotos.buscar(photoId);
    if (!foto || foto.ritualId !== ritualId || !puedeVerFoto(foto, userId)) throw new Error('La foto no existe.');
    return foto;
  }

  private async organiza(userId: string): Promise<boolean> {
    const user = await this.usuarios.buscar(userId);
    return organiza(user);
  }

  private borrarArchivo(ritualId: string, src: string): void {
    try {
      this.fotos.borrarArchivo(ritualId, src);
    } catch (error) {
      console.warn('[RITUALES] No se ha podido borrar una foto:', (error as Error).message);
    }
  }
}

