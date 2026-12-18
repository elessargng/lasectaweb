/** Los archivos de las skins del gestor. Sus rutas son relativas a cada skin (con «/»). */
export interface IArchivoSkinRepository {
  /** Guarda un archivo subido, aparte hasta que se guarde la skin: su ruta. */
  subir(id: string, datos: Buffer, extension: string): Promise<string>;
  /** Le cambia el nombre (o la carpeta). */
  moverArchivo(id: string, de: string, a: string): Promise<void>;
  borrarArchivo(id: string, ruta: string): Promise<void>;
}
