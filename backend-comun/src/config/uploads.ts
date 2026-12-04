import path from 'path';

/** Ruta pública con la que se sirven las subidas. */
export const RUTA_UPLOADS = '/uploads';

/** La carpeta de las subidas (UPLOAD_DIR, por defecto ./uploads), absoluta. */
export function carpetaUploads(env: NodeJS.ProcessEnv = process.env): string {
  const carpeta = env.UPLOAD_DIR || './uploads';
  return path.isAbsolute(carpeta) ? carpeta : path.resolve(process.cwd(), carpeta);
}

/** La carpeta de los archivos de La Biblioteca (LIBRARY_STORAGE_PATH, por defecto ./uploads/library), absoluta. */
export function carpetaBiblioteca(env: NodeJS.ProcessEnv = process.env): string {
  const carpeta = env.LIBRARY_STORAGE_PATH || './uploads/library';
  return path.isAbsolute(carpeta) ? carpeta : path.resolve(process.cwd(), carpeta);
}
