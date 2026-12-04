/** Una versión de un documento por guardar: su archivo ya está en la carpeta de la biblioteca. */
export interface NuevaVersionDto {
  id: string;
  documentId: string;
  label: string;
  filename: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
}
