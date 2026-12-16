import { open } from 'sqlite';
import sqlite3 from 'sqlite3';
import { describe, expect, it } from 'vitest';
import { migracionesBotc } from '../src/database/sqlite/migraciones';

/** Una base en memoria, migrada (sin base de la web de la que copiar). */
const baseMigrada = async () => {
  const db = await open({ filename: ':memory:', driver: sqlite3.Database });
  await migracionesBotc(null)(db);
  return db;
};

describe('la migración de las salas (004)', () => {
  it('una base nueva se queda con la tabla de salas, vacía, y sin la de la sala única', async () => {
    const db = await baseMigrada();
    expect(await db.all('SELECT * FROM salas')).toEqual([]);
    expect(await db.get("SELECT name FROM sqlite_master WHERE name = 'sala_en_curso'")).toBeUndefined();
  });

  it('la partida que había en la sala única sigue en la sala «la-secta»', async () => {
    const db = await baseMigrada();
    // Como estaba antes de la 004: la tabla de la sala única, con su partida
    await db.exec(`
      DROP TABLE salas;
      DELETE FROM schema_migrations WHERE name = '004_salas';
      CREATE TABLE sala_en_curso (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL, datos TEXT NOT NULL, actualizada DATETIME NOT NULL);
      INSERT INTO sala_en_curso VALUES (1, 1, '{"asientos":[]}', '2026-12-01T10:00:00.000Z');
    `);
    await migracionesBotc(null)(db);
    expect(await db.all('SELECT * FROM salas')).toEqual([
      { nombre: 'la-secta', creadaPor: null, creada: '2026-12-01T10:00:00.000Z', version: 1, datos: '{"asientos":[]}', actualizada: '2026-12-01T10:00:00.000Z' },
    ]);
  });
});
