/**
 * Las reglas de las skins de la sala de juego: qué puede cambiar cada una (y con qué
 * valores), qué partes son archivos, cuál toca por temporada y cómo hereda una de otra.
 * Cada cosa, en su archivo; aquí, todo junto para quien lo usa.
 */
export { contraste, FUENTES_SALA, type Pieza } from './lectura';
export * from './catalogoDeSkin';
export { archivosDe, esArchivoRelativo, mapearArchivos, nombreCapaPropia, PIEZAS } from './piezas';
export { prepararDefinicion } from './leerDefinicion';
export * from './skinGuardada';
export * from './herencia';
export * from './temporada';
