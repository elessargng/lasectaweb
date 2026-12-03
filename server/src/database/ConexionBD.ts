import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';
import fs from 'fs';
import { migrar } from './migraciones';

/**
 * La conexión con la base de datos SQLite: se abre una sola vez (con una copia de
 * seguridad antes y las migraciones después) y la comparten todos los repositorios
 * de base de datos (ver repositories/BaseBDRepository).
 */
export class ConexionBD {
  private static abierta: Promise<Database> | null = null;

  /** La conexión, abriéndola la primera vez. */
  static abrir(): Promise<Database> {
    ConexionBD.abierta ??= ConexionBD.conectar();
    return ConexionBD.abierta;
  }

  private static async conectar(): Promise<Database> {
    const dbPath = ConexionBD.ruta();
    console.log(`[BBDD] Conectando a la base de datos en: ${dbPath}`);

    // Copia de seguridad antes de las migraciones
    ConexionBD.copiaDeSeguridad(dbPath);

    const db = await open({ filename: dbPath, driver: sqlite3.Database });
    await db.exec('PRAGMA foreign_keys = ON;');
    await migrar(db);
    return db;
  }

  /** DATABASE_FILE; si no, la de la raíz del proyecto o, si no está, la de server. */
  private static ruta(): string {
    if (process.env.DATABASE_FILE) {
      return path.isAbsolute(process.env.DATABASE_FILE)
        ? process.env.DATABASE_FILE
        : path.resolve(process.cwd(), process.env.DATABASE_FILE);
    }
    const rootDbPath = path.resolve(process.cwd(), '../database.sqlite');
    if (fs.existsSync(rootDbPath)) return rootDbPath;
    const localDbPath = path.resolve(process.cwd(), 'database.sqlite');
    if (fs.existsSync(localDbPath)) return localDbPath;
    return rootDbPath;
  }

  private static copiaDeSeguridad(dbPath: string): void {
    try {
      if (fs.existsSync(dbPath)) {
        const backupsDir = path.resolve(process.cwd(), 'backups');
        if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(backupsDir, `database_${timestamp}.sqlite`);
        fs.copyFileSync(dbPath, backupPath);
        console.log(`[BBDD BACKUP] Copia de seguridad guardada con éxito en: ${backupPath}`);
      }
    } catch (error) {
      console.error('[BBDD BACKUP WARNING] No se pudo crear la copia de seguridad:', error);
    }
  }
}
