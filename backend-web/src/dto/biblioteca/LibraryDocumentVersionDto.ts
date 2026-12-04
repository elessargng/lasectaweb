/** Una versión (un archivo) de un documento. */
export interface LibraryDocumentVersionDto {
  id: string;
  documentId: string;
  label: string;
  filename: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}
