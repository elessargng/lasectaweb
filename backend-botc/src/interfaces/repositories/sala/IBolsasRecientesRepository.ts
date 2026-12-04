/** Las bolsas que ha montado el narrador virtual en las últimas partidas de cada usuario. */
export interface IBolsasRecientesRepository {
  /** Las `cuantas` últimas suyas, la más reciente primero (cada una, sus personajes). */
  de(userId: string, cuantas: number): Promise<string[][]>;
  /** Apunta una y borra las que ya no están entre las `cuantas` últimas. */
  apuntar(userId: string, personajes: string[], cuantas: number): Promise<void>;
}
