import type { DatosSkinDto } from './DatosSkinDto';

/** Una skin como está guardada: de dónde es, lo que guarda y los archivos que tiene. */
export interface SkinGuardadaDto {
  /** Su id: minúsculas, números y guiones. */
  id: string;
  /** repo: viene con el código y no se cambia; local: del gestor. */
  origen: 'repo' | 'local';
  /** Lo que guarda (vacío si no guarda nada). */
  datos: DatosSkinDto;
  /** Si lo que guarda no se puede leer, por qué. */
  error?: string;
  /** Cada archivo suyo (ruta relativa con «/») y cuándo cambió (ms). */
  archivos: Record<string, number>;
  /** Los de esos archivos que se han subido y esperan a que se guarde la skin. */
  subidos: string[];
  /** Lo último que cambió (ISO). */
  actualizadaEn: string;
}
