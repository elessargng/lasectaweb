import multer from 'multer';
import type { RequestHandler } from 'express';

/** Lo más que se recibe de un archivo (el vídeo de una skin); nginx admite 20 MB en /botc/. */
export const MAX_SUBIDA = 15 * 1024 * 1024;

const recibir = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SUBIDA, files: 1 } });

/**
 * Recibe en memoria (req.file.buffer) el archivo de ese campo del formulario: lo
 * comprueba y lo guarda el servicio. Si es demasiado grande o el formulario no vale,
 * responde aquí mismo con un 400 y el motivo.
 */
export const subidaBotc =
  (campo: string): RequestHandler =>
  (req, res, next) => {
    recibir.single(campo)(req, res, (error: unknown) => {
      if (!error) return next();
      const grande = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE';
      res.status(400).json({ error: grande ? 'Ese archivo es demasiado grande (como mucho 15 MB).' : 'No se pudo recibir el archivo.' });
    });
  };
