import * as gestion from '../../models/skins/gestion';
import type { SkinModel } from '../../models/skins/SkinModel';
import { datosDeSkin } from '../../models/skins/skins';
import type { SkinsLeidas } from './SkinsLeidas';

/** Las skins nuevas del gestor (clase común de SkinService): una vacía que hereda de otra, o la copia entera de una. Sin publicar. */
export class AltasDeSkin {
  constructor(
    private readonly skins: SkinModel,
    private readonly lectura: SkinsLeidas,
  ) {}

  /** Una nueva que hereda de `hereda` y no cambia nada todavía: su id. */
  async vacia(nombre: unknown, hereda: unknown): Promise<string> {
    const todas = await this.lectura.leidas();
    const cabecera = { nombre: gestion.nombreLibre(nombre, todas), hereda: gestion.madreDeNueva(hereda, todas), publicada: false };
    const id = gestion.idLibre(cabecera.nombre, todas);
    await this.skins.guardar(id, datosDeSkin(cabecera, {}));
    return id;
  }

  /** Una copia entera de esa (sus archivos y lo que guarda): su id, o null si esa no existe. */
  async copia(id: string, nombre: unknown): Promise<string | null> {
    const todas = await this.lectura.leidas();
    const origen = gestion.clonable(id, todas);
    if (!origen) return null;
    const cabecera = { ...origen.cabecera, nombre: gestion.nombreLibre(nombre, todas), publicada: false };
    const nueva = gestion.idLibre(cabecera.nombre, todas);
    await this.skins.copiar(id, nueva);
    await this.skins.guardar(nueva, datosDeSkin(cabecera, origen.propia));
    return nueva;
  }
}
