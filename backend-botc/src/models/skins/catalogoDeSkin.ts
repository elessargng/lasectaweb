import type { ReglaArchivo } from '@lasecta/backend-comun/models/archivos';

/**
 * Las reglas de las skins de la sala de juego: qué puede cambiar cada una (y con qué
 * valores), qué partes son archivos, cuál toca por temporada y cómo hereda una de otra.
 */

/** La skin de serie: el aspecto de siempre de la sala. Todas heredan de ella; no se cambia. */
export const SKIN_DE_SERIE = 'default';

/** Los colores de la paleta de la sala que puede cambiar una skin (el cliente sabe a qué variable va cada uno). */
export const COLORES_SKIN = [
  'fondo', 'superficie', 'superficieAlta', 'superficieMaxima', 'texto', 'textoTenue', 'borde',
  'acento', 'acentoClaro', 'acentoOscuro', 'contenedor', 'grimorio', 'grimorioClaro', 'grimorioHondo',
  'peligro', 'peligroClaro', 'peligroHondo', 'peligroPalido', 'bueno', 'buenoClaro',
] as const;

/**
 * El efecto propio: las imágenes (mejor con transparencia) que sube quien monta la skin,
 * en capas una encima de otra (cada una gira o no, hacia un lado o al otro), y cómo se
 * mueven. Va como efecto «propio», con sus ajustes.
 */
export const EFECTO_PROPIO = 'propio';
export const MOVIMIENTOS_PROPIO = ['aparecer', 'caer', 'subir', 'derecha', 'izquierda'] as const;
export const GIROS_PROPIO = ['no', 'horario', 'antihorario'] as const;

/** Los efectos (ajustes del motor de partículas del cliente) que puede llevar una skin. */
export const EFECTOS_SKIN = [
  'nieve', 'lluvia', 'tormenta', 'niebla', 'ascuas', 'luciernagas', 'hojas', 'petalos',
  'ceniza', 'polvoDorado', 'murcielagos', 'polvoDoom', 'humoOscuro', 'runas', 'coposFractales', 'chispazos',
] as const;

/** Las sillas de los asientos libres que puede poner una skin (las de la sala: client/src/botc/marcas.ts). */
export const SILLAS_SKIN = ['comedor', 'clasica', 'tronos'] as const;

/** Las manos levantadas que puede imponer una skin (las de la sala: client/src/botc/marcas.ts, sin «al azar»). */
export const MANOS_SKIN = ['defecto', 'laton', 'cinco', 'guante', 'esqueleto', 'guantelete'] as const;
/** Los gestos de una mano propia de la skin (los de la sala: client/src/botc/formasMano.ts), una imagen cada uno. */
export const FORMAS_MANO_SKIN = ['palma', 'tijera', 'puno', 'peineta', 'paz', 'cuernos', 'lagarto', 'spock', 'senalar'] as const;

/** Los ángulos de la silla vacía (los de la izquierda; los de la derecha, en espejo): una imagen por ángulo. */
export const ANGULOS_SILLA = ['arriba', 'arriba-izquierda', 'izquierda', 'abajo-izquierda', 'abajo'] as const;

/** Las capas de la ciudad del centro de la plaza que se pueden cambiar (no se dibujan otras: solo se sustituyen). */
export const CAPAS_CIUDAD = [
  'cielo-dia',
  'cielo-ocaso',
  'cielo-noche',
  'ciudad-dia',
  'ciudad-noche',
  // Las luces de noche (encajan al píxel sobre la ciudad): la esfera del reloj, el farol y tres tandas de ventanas
  'luces-reloj',
  'luces-farol',
  'luces-v1',
  'luces-v2',
  'luces-v3',
  'sol',
  'luna',
  'nube-1',
  'nube-2',
  'nube-3',
  // Las aves: una tira de 4 fotogramas del aleteo, en fila (cuervos de noche, golondrinas de día)
  'cuervo',
  'golondrina',
] as const;

const MB = 1024 * 1024;
/** Lo que se puede subir para una skin y cuánto puede ocupar cada formato. */
export const REGLA_RECURSO_SKIN: ReglaArchivo = {
  maximos: { jpg: 5 * MB, png: 5 * MB, webp: 5 * MB, gif: 8 * MB, mp4: 15 * MB, webm: 15 * MB, mp3: 8 * MB, ogg: 8 * MB, woff2: 2 * MB, ttf: 2 * MB, otf: 2 * MB, svg: 200 * 1024 },
  noValido: 'Ese archivo no vale: tiene que ser una imagen (JPG, PNG, WebP o GIF), un icono (SVG, sin scripts ni enlaces), un vídeo (MP4 o WebM), un sonido (MP3 u OGG) o una fuente (WOFF2, TTF u OTF).',
  demasiadoGrande: 'Ese archivo es demasiado grande (imágenes hasta 5 MB, GIF hasta 8, iconos SVG hasta 200 KB, vídeos hasta 15, sonidos hasta 8 y fuentes hasta 2).',
};
