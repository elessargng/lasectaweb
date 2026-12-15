/// <reference types="node" />
/**
 * Vuelca las skins que había en la base de datos (tabla skins, con sus archivos en
 * /uploads/skins) a carpetas, con el repositorio de skins: lo que guarda cada una y sus
 * archivos, cada uno con el nombre de su pieza. Hay que hacerlo una vez en cada sitio donde hubiera skins en la base:
 *
 *   npm run skins:volcar -- <base.sqlite> <carpeta de uploads> <destino> [id-viejo=carpeta …]
 *
 * Por ejemplo, para las del repositorio (Doom y Navidad):
 *   npm run skins:volcar -- prueba.sqlite ../backend-web/uploads ../skins 1=doom 2=navidad
 * y en el servidor, a la carpeta de las del gestor (SKINS_DIR):
 *   npm run skins:volcar -- $DATABASE_FILE $UPLOAD_DIR skins-locales
 *
 * Sin «id=carpeta», la carpeta sale del nombre. No pisa una carpeta que ya exista.
 */
import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { datosDeSkin, idDeNombre, mapearArchivos, SKIN_DE_SERIE, validarSkin } from '../src/models/skins/skins';
import { SkinCarpetaRepository } from '../src/repositories/disco/skins/SkinCarpetaRepository';
import type { DefinicionSkinDto } from '../src/dto/skins/DefinicionSkinDto';

async function volcar(): Promise<void> {
  const [base, uploads, destino, ...nombres] = process.argv.slice(2);
  if (!base || !uploads || !destino) {
    console.error('Uso: npm run skins:volcar -- <base.sqlite> <carpeta de uploads> <destino> [id-viejo=carpeta …]');
    process.exit(1);
  }
  // Solo escribe en el destino (como si fuera la carpeta de las del gestor)
  const skins = new SkinCarpetaRepository(path.resolve(destino, '.sin-repositorio'), path.resolve(destino));
  const carpetaDe = new Map(nombres.map((n) => n.split('=') as [string, string]));
  const bd = await open({ filename: base, driver: sqlite3.Database, mode: sqlite3.OPEN_READONLY });
  const filas = await bd.all<{ id: number; nombre: string; definicion: string; publicada: number }[]>('SELECT id, nombre, definicion, publicada FROM skins ORDER BY id');
  await bd.close();

  for (const fila of filas) {
    const id = carpetaDe.get(String(fila.id)) ?? idDeNombre(fila.nombre);
    const carpeta = path.resolve(destino, id);
    if (fs.existsSync(carpeta)) {
      console.log(`${fila.nombre}: ya está en ${carpeta}, no se toca`);
      continue;
    }
    fs.mkdirSync(carpeta, { recursive: true });
    const definicion = JSON.parse(fila.definicion) as DefinicionSkinDto;
    // Cada archivo subido (/uploads/skins/<uuid>.<ext>), al nombre de su pieza
    const propia = mapearArchivos(definicion, (ruta, pieza) => {
      const subido = path.join(uploads, ruta.replace(/^\/uploads\//, ''));
      const archivo = `${pieza.nombre}${path.extname(ruta)}`;
      fs.mkdirSync(path.dirname(path.join(carpeta, archivo)), { recursive: true });
      fs.copyFileSync(subido, path.join(carpeta, archivo));
      return archivo;
    });
    await skins.guardar(id, datosDeSkin({ nombre: fila.nombre, hereda: SKIN_DE_SERIE, publicada: fila.publicada === 1 }, propia));

    // Y se lee otra vez, para ver que vale
    const guardada = await skins.leer(id);
    const leida = guardada ? validarSkin(guardada) : { error: 'no se ha guardado' };
    console.log(`${fila.nombre} → ${carpeta}${'error' in leida ? `  ¡NO VALE! ${leida.error}` : ''}`);
  }
}

volcar().catch((e) => {
  console.error(e);
  process.exit(1);
});
