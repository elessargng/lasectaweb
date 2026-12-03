import type { IRitualRepository } from '../../../interfaces/repositories/web/rituales/IRitualRepository';
import type { RitualDto } from '../../../dto/web/rituales/RitualDto';
import type { RitualInputDto } from '../../../dto/web/rituales/RitualInputDto';
import type { NuevoRitualDto } from '../../../dto/web/rituales/NuevoRitualDto';

/** Los rituales guardados (sin sus inscripciones ni sus fotos: tienen su modelo). */
export class RitualModel {
  constructor(private readonly rituales: IRitualRepository) {}

  /** Los que empiezan en ese intervalo (fechas ISO). */
  entre(desde: string, hasta: string): Promise<RitualDto[]> {
    return this.rituales.listBetween(desde, hasta);
  }

  /** Los que tienen alguna foto, del más reciente al más antiguo. */
  conFotos(): Promise<RitualDto[]> {
    return this.rituales.listWithPhotos();
  }

  buscar(id: string): Promise<RitualDto | undefined> {
    return this.rituales.findById(id);
  }

  convocar(ritual: NuevoRitualDto): Promise<void> {
    return this.rituales.create(ritual);
  }

  modificar(id: string, datos: RitualInputDto): Promise<void> {
    return this.rituales.update(id, datos);
  }

  /** Lo borra, con sus inscripciones y sus fotos de la base de datos (los archivos no: FotoRitualModel). */
  borrar(id: string): Promise<void> {
    return this.rituales.delete(id);
  }
}
