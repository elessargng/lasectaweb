import type { Database } from 'sqlite';

/** Hace el trabajo en una transacción: si falla algo, la deshace y relanza el error. */
export async function enTransaccion<T>(db: Database, trabajo: () => Promise<T>): Promise<T> {
  await db.exec('BEGIN TRANSACTION');
  try {
    return await confirmar(db, await trabajo());
  } catch (err) {
    await db.exec('ROLLBACK');
    throw err;
  }
}

async function confirmar<T>(db: Database, resultado: T): Promise<T> {
  await db.exec('COMMIT');
  return resultado;
}
