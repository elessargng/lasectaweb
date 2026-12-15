import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { leerConfigAuth } from './auth';

/**
 * Carga el .env antes que nada (se importa lo primero en index.ts): lo leen la
 * configuración y los repositorios al construirse. Se busca en varias rutas para
 * que valga en desarrollo, en producción, con PM2 o desde dist.
 */
const rutas = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env'),
];

const encontrado = rutas.find((ruta) => fs.existsSync(ruta));
if (encontrado) {
  dotenv.config({ path: encontrado });
  console.log(`[ENV] Cargado archivo de entorno desde: ${encontrado}`);
} else {
  dotenv.config();
  console.log('[ENV] Cargando entorno con configuración por defecto.');
}

// Sin JWT_SECRET el servidor no arranca (ver leerConfigAuth)
leerConfigAuth();
