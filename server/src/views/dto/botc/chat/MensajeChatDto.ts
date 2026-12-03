/** Los canales: el general, el de los visitantes y los privados (uno por pareja, el mismo en los dos sentidos). */
export const CANAL_GENERAL = 'general';

export const CANAL_VISITANTES = 'visitantes';

export const PREFIJO_PRIVADO = 'privado:';

/** El id del canal privado entre dos participantes. */
export const canalPrivado = (a: string, b: string) => `${PREFIJO_PRIVADO}${[a, b].sort().join(':')}`;

/** Lo más largo que puede ser un mensaje. */
export const LARGO_MAXIMO_MENSAJE = 500;

export interface MensajeChatDto {
  id: string;
  canal: string;
  /** id del participante que lo escribe. */
  autor: string;
  /** Su nombre al escribirlo (por si luego cambia o se va). */
  autorNombre: string;
  texto: string;
  /** Cuándo (ms). */
  hora: number;
}
