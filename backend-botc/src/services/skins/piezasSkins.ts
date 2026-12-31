import type { IArchivoSkinRepository } from '../../interfaces/repositories/skins/IArchivoSkinRepository';
import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import { SkinModel } from '../../models/skins/SkinModel';
import { AltasDeSkin } from './AltasDeSkin';
import { ArchivosDeSkin } from './ArchivosDeSkin';
import { CatalogoSkins } from './CatalogoSkins';
import { SkinsLeidas } from './SkinsLeidas';

/** Con lo que trabaja SkinService. */
export interface PiezasSkins {
  skins: SkinModel;
  /** Las skins leídas y comprobadas, y cómo se monta cada una. */
  lectura: SkinsLeidas;
  /** Lo que se publica (también lo usa la sala de juego). */
  publicadas: CatalogoSkins;
  archivos: ArchivosDeSkin;
  altas: AltasDeSkin;
}

/** Dónde están las skins y sus archivos, y cómo se publican. */
export interface OrigenSkins {
  repositorio: ISkinRepository;
  archivos: IArchivoSkinRepository;
  hoy: () => Date;
  rutaPublica: string;
}

/** Monta, sobre esos repositorios, el modelo y las clases comunes de las skins. */
export function piezasSkins({ repositorio, archivos, hoy, rutaPublica }: OrigenSkins): PiezasSkins {
  const skins = new SkinModel(repositorio, archivos);
  const lectura = new SkinsLeidas(repositorio, archivos, rutaPublica);
  const publicadas = new CatalogoSkins(lectura, hoy);
  return { skins, lectura, publicadas, archivos: new ArchivosDeSkin(skins, lectura), altas: new AltasDeSkin(skins, lectura) };
}
