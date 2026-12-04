import type { IFuenteDjinnRepository } from '../../interfaces/repositories/catalogo/IFuenteDjinnRepository';
import type { ReglaDjinnDto } from '../../dto/catalogo/ReglaDjinnDto';

/** La fuente de las reglas del Djinn, sea cual sea (ver IFuenteDjinnRepository). */
export class FuenteDjinnModel {
  constructor(private readonly fuente: IFuenteDjinnRepository) {}

  reglas(): Promise<ReglaDjinnDto[]> {
    return this.fuente.obtenerReglas();
  }
}
