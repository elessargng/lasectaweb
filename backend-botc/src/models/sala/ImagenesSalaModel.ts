import { comprobarArchivo } from '@lasecta/backend-comun/models/archivos';
import { comprobarImagen, leerDataUrl, type ReglaImagen } from '@lasecta/backend-comun/models/imagenes';
import { SALA_AVATARES } from './Participantes';
import { AVATAR_SALA, FONDO_SALA, FONDO_SALA_BIBLIOTECA } from './imagenes';
import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';

/** Las colecciones en las que se guardan (las rutas ya guardadas siguen valiendo). */
const AVATARES = 'sala';
const FONDOS = 'sala/fondos';

/** Lo que se guarda o el porqué de que no. */
export type Guardado = { ruta: string } | { error: string };

/** Las imágenes que se suben a la sala (y el fondo de la Biblioteca, que puede ser un vídeo): se comprueban (ver imagenes.ts) y se guardan. */
export class ImagenesSalaModel {
  constructor(private readonly repositorio: IImagenRepository) {}

  /** Un avatar propio para la sala: un JPEG o un GIF (animado o no) en data URL. */
  guardarAvatar(dataUrl: unknown): Guardado {
    const imagen = leerDataUrl(dataUrl);
    return imagen ? this.guardar(AVATARES, imagen.datos, AVATAR_SALA) : { error: AVATAR_SALA.noValida };
  }

  /** El avatar si es uno de los permitidos (predefinido o subido a la sala); si no, null (el por defecto). */
  avatarValido(valor: unknown): string | null {
    if (typeof valor !== 'string') return null;
    return SALA_AVATARES.includes(valor) || this.repositorio.existe(AVATARES, valor) ? valor : null;
  }

  /** Un fondo para la sala, subido por el narrador: JPEG, PNG o WebP. */
  guardarFondo(datos: Buffer): Guardado {
    return this.guardar(FONDOS, datos, FONDO_SALA);
  }

  /** Un fondo para la sala, de la Biblioteca: una imagen como las que se suben o un vídeo (MP4 o WebM). */
  guardarFondoDeBiblioteca(datos: Buffer): Guardado {
    const comprobado = comprobarArchivo(datos, FONDO_SALA_BIBLIOTECA);
    if ('error' in comprobado) return comprobado;
    return { ruta: this.repositorio.guardar(FONDOS, comprobado.formato, datos) };
  }

  private guardar(coleccion: string, datos: Buffer, regla: ReglaImagen): Guardado {
    const comprobada = comprobarImagen(datos, regla);
    if ('error' in comprobada) return comprobada;
    return { ruta: this.repositorio.guardar(coleccion, comprobada.formato, datos) };
  }
}
