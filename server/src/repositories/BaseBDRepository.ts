import type { Database } from 'sqlite';
import { ConexionBD } from '../database/ConexionBD';

/**
 * La base de los repositorios que guardan en la base de datos: les da la conexión
 * (la de siempre, o la que se les pase) y las transacciones. No es un repositorio:
 * no tiene contrato ni datos propios.
 */
export abstract class BaseBDRepository {
  constructor(private readonly conexion: () => Promise<Database> = ConexionBD.abrir) {}

  /** La conexión con la base de datos. */
  protected db(): Promise<Database> {
    return this.conexion();
  }

  /** Hace el trabajo en una transacción: COMMIT si va bien, ROLLBACK (y el error) si falla. */
  protected async transaccion<T>(trabajo: (db: Database) => Promise<T>): Promise<T> {
    const db = await this.db();
    await db.exec('BEGIN TRANSACTION');
    try {
      const resultado = await trabajo(db);
      await db.exec('COMMIT');
      return resultado;
    } catch (err) {
      await db.exec('ROLLBACK');
      throw err;
    }
  }
}
