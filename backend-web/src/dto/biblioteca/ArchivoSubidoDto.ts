/** El archivo que sube el middleware de subida (multer). */
export interface ArchivoSubidoDto {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}
