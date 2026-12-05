import type { CapaPropia, EfectoPropio } from '../tipos';

/** Una capa nueva del efecto propio: sin imagen todavía, girando despacio como las agujas del reloj. */
export const CAPA_NUEVA: CapaPropia = { imagen: '', giro: 'horario', vueltas: 6 };

/** Los ajustes con los que empieza un efecto propio. */
export const PROPIO_NUEVO: EfectoPropio = { capas: [CAPA_NUEVA], movimiento: 'aparecer', tamano: [30, 70], velocidad: 40 };
