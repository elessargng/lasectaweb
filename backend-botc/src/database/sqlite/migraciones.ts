import fs from 'fs';
import type { Database } from 'sqlite';
import { aplicarMigracion, migracionAplicada, prepararMigraciones } from '@lasecta/backend-comun/database/sqlite/migraciones';

/**
 * Las tablas de Clocktower online, en el orden en que se copian (antes las que
 * otras nombran en sus claves: los idiomas antes que las traducciones, las
 * partidas antes que sus participantes).
 */
export const TABLAS_BOTC = [
  'idiomas',
  'personajes',
  'reglas_djinn',
  'traducciones_personajes',
  'sincronizaciones',
  'sala_partidas',
  'sala_partidas_participantes',
  'sala_configuracion',
  'sala_perfiles',
  'sala_en_curso',
  'narrador_bolsas_recientes',
] as const;

const COPIA = '002_copiar_de_la_base_de_la_web';

/**
 * Las salas: antes había una sola, con su partida en sala_en_curso (una fila). Ahora
 * cada sala tiene su fila, con su partida en curso (si la ha guardado). La que hubiera
 * sigue en la sala «la-secta».
 */
const SALAS = `
  CREATE TABLE IF NOT EXISTS salas (
    nombre TEXT PRIMARY KEY,
    creadaPor TEXT,
    creada DATETIME NOT NULL,
    version INTEGER,
    datos TEXT,
    actualizada DATETIME
  );
  INSERT OR IGNORE INTO salas (nombre, creadaPor, creada, version, datos, actualizada)
    SELECT 'la-secta', NULL, actualizada, version, datos, actualizada FROM sala_en_curso WHERE id = 1;
  DROP TABLE sala_en_curso;
`;

/**
 * Los personajes se ven solo en las dos versiones de La Secta (lasecta-es y lasecta-en,
 * que genera la sincronización: ver models/catalogo/versionesLaSecta). Los paquetes de
 * traducción copiados de la fuente se borran; al no quedar idiomas, la sincronización
 * del arranque genera las dos.
 */
const SOLO_LA_SECTA = `
  DELETE FROM traducciones_personajes WHERE idiomaId NOT IN ('lasecta-es', 'lasecta-en');
  DELETE FROM idiomas WHERE id NOT IN ('lasecta-es', 'lasecta-en');
`;

/** Las migraciones que van detrás de la copia de la base de la web (que es de las primeras tablas). */
async function despuesDeLaCopia(db: Database): Promise<void> {
  await aplicarMigracion(db, '004_salas', async (db) => {
    await db.exec(SALAS);
  });
  await aplicarMigracion(db, '005_solo_las_versiones_de_la_secta', async (db) => {
    await db.exec(SOLO_LA_SECTA);
  });
}

/**
 * Las migraciones de la base de Clocktower online (botc.sqlite), en orden. Cada
 * una se aplica una sola vez y no se cambia nunca: los arreglos van en una nueva.
 *
 * Estas tablas estaban en la base de la web: la 001 las crea como estaban al
 * separarlas (sin las claves que apuntaban a users, que es de la web: las cuentas
 * se leen de su API) y la 002 copia lo que hubiera en la base de la web
 * (`baseDeLaWeb`), si existe. Allí siguen hasta que la web las borre.
 */
export function migracionesBotc(baseDeLaWeb: string | null) {
  return async function migrar(db: Database): Promise<void> {
    await prepararMigraciones(db);

    await aplicarMigracion(db, '001_tablas_de_clocktower', async (db) => {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS idiomas (
          id TEXT PRIMARY KEY,
          nombre TEXT NOT NULL,
          codigo TEXT NOT NULL,
          sincronizadoEn DATETIME NOT NULL,
          tieneGeneros INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS personajes (
          id TEXT PRIMARY KEY,
          nombre TEXT NOT NULL,
          tipo TEXT NOT NULL,
          edicion TEXT NOT NULL,
          habilidad TEXT NOT NULL,
          recordatorios TEXT,
          recordatoriosGlobales TEXT,
          primeraNocheOrden INTEGER,
          primeraNocheRecordatorio TEXT,
          otrasNochesOrden INTEGER,
          otrasNochesRecordatorio TEXT,
          preparacion INTEGER NOT NULL DEFAULT 0,
          especial TEXT,
          icono TEXT,
          iconoOrigen TEXT,
          sincronizadoEn DATETIME NOT NULL,
          iconoBueno TEXT,
          iconoBuenoOrigen TEXT,
          iconoMalvado TEXT,
          iconoMalvadoOrigen TEXT
        );

        CREATE TABLE IF NOT EXISTS reglas_djinn (
          personajeA TEXT NOT NULL,
          personajeB TEXT NOT NULL,
          texto TEXT NOT NULL,
          sincronizadoEn DATETIME NOT NULL,
          PRIMARY KEY (personajeA, personajeB)
        );

        CREATE TABLE IF NOT EXISTS traducciones_personajes (
          idiomaId TEXT NOT NULL,
          genero TEXT NOT NULL DEFAULT '',
          personajeId TEXT NOT NULL,
          nombre TEXT,
          habilidad TEXT,
          recordatorios TEXT,
          recordatoriosGlobales TEXT,
          primeraNocheRecordatorio TEXT,
          otrasNochesRecordatorio TEXT,
          PRIMARY KEY (idiomaId, genero, personajeId),
          FOREIGN KEY (idiomaId) REFERENCES idiomas(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS sincronizaciones (
          id TEXT PRIMARY KEY,
          ultimoIntento DATETIME NOT NULL,
          ultimoExito DATETIME,
          error TEXT
        );

        CREATE TABLE IF NOT EXISTS sala_partidas (
          id TEXT PRIMARY KEY,
          fecha DATETIME NOT NULL,
          guion TEXT,
          edicion TEXT,
          ganador TEXT NOT NULL,
          dias INTEGER NOT NULL,
          jugadores INTEGER NOT NULL,
          causas TEXT NOT NULL DEFAULT '[]',
          mesa TEXT,
          narradoresNombres TEXT,
          npcs TEXT,
          votaciones TEXT,
          diario TEXT
        );

        CREATE TABLE IF NOT EXISTS sala_partidas_participantes (
          partidaId TEXT NOT NULL,
          userId TEXT NOT NULL,
          papel TEXT NOT NULL,
          roles TEXT NOT NULL DEFAULT '[]',
          rolFinal TEXT,
          alineamientoInicial TEXT,
          alineamientoFinal TEXT,
          gano INTEGER,
          vivo INTEGER,
          causas TEXT NOT NULL DEFAULT '[]',
          nominaciones INTEGER NOT NULL DEFAULT 0,
          nominado INTEGER NOT NULL DEFAULT 0,
          votos INTEGER NOT NULL DEFAULT 0,
          ejecutado INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (partidaId, userId),
          FOREIGN KEY (partidaId) REFERENCES sala_partidas(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_sala_partidas_participantes_user ON sala_partidas_participantes(userId);

        CREATE TABLE IF NOT EXISTS sala_configuracion (
          userId TEXT PRIMARY KEY,
          datos TEXT NOT NULL,
          actualizadoEn DATETIME NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sala_perfiles (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId TEXT NOT NULL,
          nombre TEXT NOT NULL COLLATE NOCASE,
          datos TEXT NOT NULL,
          actualizadoEn DATETIME NOT NULL,
          UNIQUE(userId, nombre)
        );

        CREATE TABLE IF NOT EXISTS sala_en_curso (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          version INTEGER NOT NULL,
          datos TEXT NOT NULL,
          actualizada DATETIME NOT NULL
        );

        CREATE TABLE IF NOT EXISTS narrador_bolsas_recientes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId TEXT NOT NULL,
          personajes TEXT NOT NULL,
          creadaEn DATETIME NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_narrador_bolsas_recientes_userId ON narrador_bolsas_recientes(userId);
      `);
    });

    // Las skins de la sala de juego (ver models/skins): la definición, en JSON
    await aplicarMigracion(db, '003_skins', async (db) => {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS skins (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL UNIQUE COLLATE NOCASE,
          definicion TEXT NOT NULL,
          publicada INTEGER NOT NULL DEFAULT 0,
          actualizadaEn DATETIME NOT NULL
        );
      `);
    });

    // La copia (si ya se hizo, solo queda lo de después). La base de la web se adjunta
    // fuera de la transacción (SQLite no deja hacerlo dentro)
    if (await migracionAplicada(db, COPIA)) return despuesDeLaCopia(db);
    const hayWeb = !!baseDeLaWeb && fs.existsSync(baseDeLaWeb);
    if (hayWeb) await db.run('ATTACH DATABASE ? AS web', [baseDeLaWeb]);
    try {
      await aplicarMigracion(db, COPIA, async (db) => {
        if (!hayWeb) return;
        for (const tabla of TABLAS_BOTC) {
          const enLaWeb = await db.get("SELECT name FROM web.sqlite_master WHERE type = 'table' AND name = ?", [tabla]);
          if (!enLaWeb) continue;
          const { n } = (await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM main.${tabla}`))!;
          if (n > 0) continue;
          const propias = new Set((await db.all<{ name: string }[]>(`PRAGMA main.table_info(${tabla})`)).map((c) => c.name));
          const columnas = (await db.all<{ name: string }[]>(`PRAGMA web.table_info(${tabla})`)).map((c) => c.name).filter((c) => propias.has(c));
          const lista = columnas.map((c) => `"${c}"`).join(', ');
          await db.exec(`INSERT INTO main.${tabla} (${lista}) SELECT ${lista} FROM web.${tabla}`);
          const { copiadas } = (await db.get<{ copiadas: number }>(`SELECT COUNT(*) AS copiadas FROM main.${tabla}`))!;
          console.log(`[MIGRATION] ${tabla}: ${copiadas} filas copiadas de la base de la web.`);
        }
      });
    } finally {
      if (hayWeb) await db.exec('DETACH DATABASE web');
    }
    await despuesDeLaCopia(db);
  };
}
