import { BaseBDRepository } from '../../BaseBDRepository';
import type { IBolsasRecientesRepository } from '../../../interfaces/repositories/sala/IBolsasRecientesRepository';
import { BolsasRecientesConsultas } from './BolsasRecientesConsultas';

/** Las bolsas que ha montado el narrador virtual en las últimas partidas de cada usuario. */
export class BolsasRecientesRepository extends BaseBDRepository implements IBolsasRecientesRepository {
  private readonly consultas = new BolsasRecientesConsultas();

  /** Las `cuantas` últimas suyas, la más reciente primero (cada una, sus personajes). */
  async de(userId: string, cuantas: number): Promise<string[][]> {
    const filas = await this.todasDe<{ personajes: string }>(this.consultas.de(userId, cuantas));
    return filas.map((f) => JSON.parse(f.personajes) as string[]);
  }

  /** Apunta una y borra las que ya no están entre las `cuantas` últimas. */
  async apuntar(userId: string, personajes: string[], cuantas: number): Promise<void> {
    await this.ejecutar(this.consultas.apuntar(userId, JSON.stringify(personajes)));
    await this.ejecutar(this.consultas.recortar(userId, cuantas));
  }
}
