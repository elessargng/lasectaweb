import type { CarpetaSkinDto } from '../../../dto/skins/CarpetaSkinDto';

/**
 * Las carpetas de las skins de la sala de juego: las del repositorio (solo se leen) y
 * las del gestor (se leen y se escriben). Cada una, un skin.yml y sus archivos; las
 * rutas de los archivos son relativas a su carpeta (con «/»).
 */
export interface ISkinRepository {
  /** Todas, de los dos sitios. */
  listar(): Promise<CarpetaSkinDto[]>;
  /** null si no existe. */
  leer(id: string): Promise<CarpetaSkinDto | null>;
  /** Escribe el skin.yml de una del gestor (crea su carpeta si no existe). */
  guardarYml(id: string, texto: string): Promise<void>;
  /** Guarda un archivo en la carpeta de una del gestor. */
  guardarArchivo(id: string, ruta: string, datos: Buffer): Promise<void>;
  /** Cambia de nombre (o de carpeta) un archivo de una del gestor. */
  moverArchivo(id: string, de: string, a: string): Promise<void>;
  /** Borra un archivo (o una carpeta entera) de una del gestor. */
  borrarArchivo(id: string, ruta: string): Promise<void>;
  /** Copia la carpeta entera de una (de cualquiera de los dos sitios) a una nueva del gestor. */
  copiar(origen: string, destino: string): Promise<void>;
  /** Borra una del gestor. false si no existía. */
  borrar(id: string): Promise<boolean>;
}
