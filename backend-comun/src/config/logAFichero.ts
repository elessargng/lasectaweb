import fs from 'fs';
import path from 'path';
import { format } from 'util';

/**
 * Lo que el servidor escribe por consola (log, info, warn, error, debug) se
 * copia también en logs/server-AAAA-MM-DD.log (en la carpeta del servidor), un fichero por día, con
 * la hora y el nivel delante. La consola sigue igual. Se activa al importarlo
 * (lo primero de index.ts, para no perder nada del arranque).
 */

// La del servidor que arranca (se arranca desde su carpeta)
const CARPETA = path.resolve(process.cwd(), 'logs');

let dia = '';
let fichero: fs.WriteStream | null = null;

/** El fichero de hoy (al cambiar de día, abre otro). */
function ficheroDeHoy(): fs.WriteStream | null {
  const hoy = new Date().toISOString().slice(0, 10);
  if (hoy !== dia) {
    fichero?.end();
    dia = hoy;
    fichero = abrir(hoy);
  }
  return fichero;
}

/** El fichero de ese día, o null si no se puede (entonces se sigue solo por consola). */
function abrir(hoy: string): fs.WriteStream | null {
  try {
    fs.mkdirSync(CARPETA, { recursive: true });
    const abierto = fs.createWriteStream(path.join(CARPETA, `server-${hoy}.log`), { flags: 'a' });
    abierto.on('error', () => (fichero = null));
    return abierto;
  } catch {
    return null;
  }
}

const NIVELES = ['log', 'info', 'warn', 'error', 'debug'] as const;

for (const nivel of NIVELES) {
  const original = console[nivel].bind(console);
  console[nivel] = (...args: unknown[]) => {
    original(...args);
    ficheroDeHoy()?.write(`${new Date().toISOString()} ${nivel.toUpperCase().padEnd(5)} ${format(...args)}\n`);
  };
}
