/** La carpeta de una skin tal cual: de dónde es, su skin.yml y sus archivos (con su fecha, para las rutas). */
export interface CarpetaSkinDto {
  id: string;
  /** repo: viene con el código y no se cambia; local: del gestor. */
  origen: 'repo' | 'local';
  /** El texto del skin.yml, o null si no tiene. */
  yml: string | null;
  /** Cada archivo (ruta relativa con «/») y cuándo cambió (ms). */
  archivos: Record<string, number>;
  /** Lo último que cambió de la carpeta (ISO). */
  actualizadaEn: string;
}
