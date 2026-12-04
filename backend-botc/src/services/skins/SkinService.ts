import { comprobarArchivo, TIPO_DE_FORMATO } from '@lasecta/backend-comun/models/archivos';
import { ImagenDiscoRepository } from '@lasecta/backend-comun/repositories/disco/ImagenRepository';
import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import {
  nombreDeSkin,
  prepararDefinicion,
  recursosSobrantes,
  REGLA_RECURSO_SKIN,
  skinDeTemporada,
} from '../../models/skins/skins';
import { SkinModel } from '../../models/skins/SkinModel';
import { RecursosSkinModel } from '../../models/skins/RecursosSkinModel';
import { SkinRepository } from '../../repositories/sqlite/skins/SkinRepository';
import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import type { CatalogoSkinsDto } from '../../dto/skins/CatalogoSkinsDto';
import type { RecursoSkinDto } from '../../dto/skins/RecursoSkinDto';
import type { SkinDto } from '../../dto/skins/SkinDto';

/** Lo que se pide no vale (el mensaje es para el usuario). */
export class SkinError extends Error {}

/**
 * Las skins de la sala de juego: el catálogo de las publicadas (con la de temporada
 * que toca) y, para la administración, crearlas, cambiarlas, publicarlas, borrarlas
 * y subir sus archivos (imágenes, vídeos, sonidos y fuentes, en /uploads/skins).
 */
export class SkinService {
  private readonly skins: SkinModel;
  private readonly recursos: RecursosSkinModel;

  constructor(
    repositorio: ISkinRepository = new SkinRepository(),
    archivos: IImagenRepository = new ImagenDiscoRepository(),
    private readonly hoy: () => Date = () => new Date(),
  ) {
    this.skins = new SkinModel(repositorio);
    this.recursos = new RecursosSkinModel(archivos);
  }

  /** Las publicadas (para elegir) y la de temporada que toca hoy, entera. */
  async catalogo(): Promise<CatalogoSkinsDto> {
    const todas = await this.skins.todas();
    return {
      skins: todas
        .filter((s) => s.publicada)
        .map((s) => ({ id: s.id, nombre: s.nombre, ...(s.definicion.descripcion ? { descripcion: s.definicion.descripcion } : {}) })),
      temporada: skinDeTemporada(todas, this.hoy()),
    };
  }

  /** Una publicada (null si no existe o no está publicada). */
  async publicada(id: number): Promise<SkinDto | null> {
    const skin = Number.isInteger(id) ? await this.skins.buscar(id) : null;
    return skin?.publicada ? skin : null;
  }

  /** Todas, también las que no están publicadas (administración). */
  todas(): Promise<SkinDto[]> {
    return this.skins.todas();
  }

  async crear(nombre: unknown, definicion: unknown): Promise<SkinDto> {
    const limpio = await this.nombreLibre(nombre);
    const preparada = prepararDefinicion(definicion ?? {});
    if ('error' in preparada) throw new SkinError(preparada.error);
    const id = await this.skins.crear(limpio, preparada.json);
    return (await this.skins.buscar(id))!;
  }

  /** Cambia lo que venga (nombre, definición, publicada): la skin, o null si no existe. */
  async cambiar(id: number, cambios: { nombre?: unknown; definicion?: unknown; publicada?: unknown }): Promise<SkinDto | null> {
    const antes = Number.isInteger(id) ? await this.skins.buscar(id) : null;
    if (!antes) return null;
    const nombre = cambios.nombre === undefined ? undefined : await this.nombreLibre(cambios.nombre, id);
    let definicion: string | undefined;
    if (cambios.definicion !== undefined) {
      const preparada = prepararDefinicion(cambios.definicion);
      if ('error' in preparada) throw new SkinError(preparada.error);
      definicion = preparada.json;
    }
    if (cambios.publicada !== undefined && typeof cambios.publicada !== 'boolean') throw new SkinError('Di si la skin está publicada o no.');
    await this.skins.cambiar(id, { nombre, definicion, publicada: cambios.publicada as boolean | undefined });
    await this.borrarSobrantes(antes);
    return this.skins.buscar(id);
  }

  /** false si no existía. Sus archivos que no use otra skin se borran. */
  async borrar(id: number): Promise<boolean> {
    const antes = Number.isInteger(id) ? await this.skins.buscar(id) : null;
    if (!antes || !(await this.skins.borrar(id))) return false;
    await this.borrarSobrantes(antes);
    return true;
  }

  /** Guarda un archivo para las skins, si es de un formato que se admite y no es demasiado grande. */
  subirRecurso(datos: Buffer | undefined): RecursoSkinDto {
    if (!datos?.length) throw new SkinError('Falta el archivo.');
    const comprobado = comprobarArchivo(datos, REGLA_RECURSO_SKIN);
    if ('error' in comprobado) throw new SkinError(comprobado.error);
    return { url: this.recursos.guardar(comprobado.formato, datos), tipo: TIPO_DE_FORMATO[comprobado.formato] };
  }

  private async nombreLibre(nombre: unknown, salvoId?: number): Promise<string> {
    const limpio = nombreDeSkin(nombre);
    if ('error' in limpio) throw new SkinError(limpio.error);
    if (await this.skins.nombreOcupado(limpio.nombre, salvoId)) throw new SkinError('Ya hay una skin con ese nombre.');
    return limpio.nombre;
  }

  /** Los archivos que usaba la skin (antes del cambio) y ya no usa ninguna. */
  private async borrarSobrantes(antes: SkinDto): Promise<void> {
    const ahora = (await this.skins.todas()).map((s) => s.definicion);
    for (const ruta of recursosSobrantes(antes.definicion, ahora)) this.recursos.borrar(ruta);
  }
}
