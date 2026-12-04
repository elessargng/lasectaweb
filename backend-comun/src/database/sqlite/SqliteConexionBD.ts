import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';
import fs from 'fs';
import type { IConexionBD } from '../../interfaces/database/IConexionBD';
import type { ResultadoEjecucionDto } from '../../dto/database/ResultadoEjecucionDto';

/**
 * La base de datos en un archivo SQLite. Al abrirla (una sola vez) hace una copia
 * de seguridad, activa las foreign keys y aplica las migraciones (las de cada
 * servidor, que se las pasa).
 */
export class SqliteConexionBD implements IConexionBD {
  private abierta: Promise<Database> | null = null;

  constructor(
    private readonly archivo: string,
    private readonly migrar: (db: Database) => Promise<void>,
  ) {}

  async abrir(): Promise<void> {
    await this.db();
  }

  async todas<T>(sql: string, parametros: readonly unknown[] = []): Promise<T[]> {
    return (await this.db()).all<T[]>(sql, parametros);
  }

  async una<T>(sql: string, parametros: readonly unknown[] = []): Promise<T | undefined> {
    return (await this.db()).get<T>(sql, parametros);
  }

  async ejecutar(sql: string, parametros: readonly unknown[] = []): Promise<ResultadoEjecucionDto> {
    const resultado = await (await this.db()).run(sql, parametros);
    return { cambios: resultado.changes ?? 0 };
  }

  async script(sql: string): Promise<void> {
    await (await this.db()).exec(sql);
  }

  async transaccion<T>(trabajo: (bd: IConexionBD) => Promise<T>): Promise<T> {
    const db = await this.db();
    await db.exec('BEGIN TRANSACTION');
    try {
      const resultado = await trabajo(this);
      await db.exec('COMMIT');
      return resultado;
    } catch (err) {
      await db.exec('ROLLBACK');
      throw err;
    }
  }

  private db(): Promise<Database> {
    this.abierta ??= this.conectar();
    return this.abierta;
  }

  private async conectar(): Promise<Database> {
    console.log(`[BBDD] Conectando a la base de datos en: ${this.archivo}`);
    this.copiaDeSeguridad();
    const db = await open({ filename: this.archivo, driver: sqlite3.Database });
    await db.exec('PRAGMA foreign_keys = ON;');
    await this.migrar(db);
    return db;
  }

  /** Antes de las migraciones, una copia del archivo en backups/ (database.sqlite: backups/database_<fecha>.sqlite). */
  private copiaDeSeguridad(): void {
    try {
      if (fs.existsSync(this.archivo)) {
        const carpeta = path.resolve(process.cwd(), 'backups');
        if (!fs.existsSync(carpeta)) fs.mkdirSync(carpeta, { recursive: true });
        const marca = new Date().toISOString().replace(/[:.]/g, '-');
        const copia = path.join(carpeta, `${path.basename(this.archivo, '.sqlite')}_${marca}.sqlite`);
        fs.copyFileSync(this.archivo, copia);
        console.log(`[BBDD BACKUP] Copia de seguridad guardada con éxito en: ${copia}`);
      }
    } catch (error) {
      console.error('[BBDD BACKUP WARNING] No se pudo crear la copia de seguridad:', error);
    }
  }
}
