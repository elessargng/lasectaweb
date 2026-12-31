import type { Database } from 'sqlite';
import { enTransaccion } from './transaccion';

/**
 * Cómo se aplican las migraciones de cada servidor: cada una una sola vez (se
 * apunta en schema_migrations) y dentro de una transacción. Una migración ya
 * aplicada no se cambia nunca: los arreglos van en una migración nueva.
 */

/** La tabla donde se apuntan las migraciones aplicadas (si no está, la crea). */
export async function prepararMigraciones(db: Database): Promise<void> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      appliedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

/** Si esa migración ya está aplicada. */
export async function migracionAplicada(db: Database, name: string): Promise<boolean> {
  return !!(await db.get('SELECT name FROM schema_migrations WHERE name = ?', [name]));
}

/** Aplica una migración si aún no lo está: en una transacción, y la apunta en schema_migrations. */
export async function aplicarMigracion(db: Database, name: string, migrationFn: (db: Database) => Promise<void>): Promise<void> {
  if (await migracionAplicada(db, name)) return;
  console.log(`[MIGRATION] Aplicando migración: ${name}`);
  await enTransaccion(db, async () => {
    await migrationFn(db);
    await db.run('INSERT INTO schema_migrations (name) VALUES (?)', [name]);
  }).catch((err) => falloDeMigracion(name, err));
  console.log(`[MIGRATION] Migración ${name} aplicada con éxito.`);
}

function falloDeMigracion(name: string, err: unknown): never {
  console.error(`[MIGRATION ERROR] Error aplicando migración ${name}. Se realizó ROLLBACK.`, err);
  throw err;
}
