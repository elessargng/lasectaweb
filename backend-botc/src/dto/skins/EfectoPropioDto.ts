/**
 * El efecto propio: imágenes subidas (mejor con transparencia), de 1 a 4 capas una encima
 * de otra, cada una girando o no (vueltas por minuto); cómo se mueven (aparecen y se
 * apagan, caen, suben o cruzan hacia un lado), su tamaño en px y su velocidad en px/s.
 */
export interface EfectoPropioDto {
  capas: { imagen: string; giro: 'no' | 'horario' | 'antihorario'; vueltas?: number }[];
  movimiento: 'aparecer' | 'caer' | 'subir' | 'derecha' | 'izquierda';
  tamano: [number, number];
  velocidad: number;
  brillo?: boolean;
}
