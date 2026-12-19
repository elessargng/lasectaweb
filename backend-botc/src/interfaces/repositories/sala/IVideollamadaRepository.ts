import type { PermisosVideoDto } from '../../../dto/sala/PermisosVideoDto';
import type { PeticionPaseVideoDto } from '../../../dto/sala/PeticionPaseVideoDto';

/**
 * El servidor de vídeo (el que reparte las cámaras y los micrófonos). Quien lo usa
 * solo conoce esta interfaz: hoy es LiveKit, mañana podría ser otro.
 * Una «sala» de vídeo es un espacio donde todos se ven y se oyen: la principal
 * (la plaza) y una por conversación privada.
 */
export interface IVideollamadaRepository {
  /** Dirección a la que se conectan los navegadores. */
  readonly urlPublica: string;
  /** Un pase para entrar en una sala con esos permisos (lo usa el navegador). */
  token(peticion: PeticionPaseVideoDto): Promise<string>;
  /** Cambia los permisos de alguien que ya está dentro (si no está, no hace nada). */
  cambiarPermisos(sala: string, identidad: string, permisos: PermisosVideoDto): Promise<void>;
  /** Saca a alguien de una sala (si no está, no hace nada). */
  expulsar(sala: string, identidad: string): Promise<void>;
  /** Cierra una sala y saca a todos (si no existe, no hace nada). */
  cerrarSala(sala: string): Promise<void>;
}
