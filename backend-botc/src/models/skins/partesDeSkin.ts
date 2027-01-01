import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import { deColor, entre, imagen, imagenesPorClave, letra, MAX_DESCRIPCION, sonido, texto, unaDe, type JuegoDeImagenes, type Lectura } from './camposDeSkin';
import { ANGULOS_SILLA, CAPAS_CIUDAD, COLORES_SKIN, FORMAS_MANO_SKIN, SILLAS_SKIN } from './catalogoDeSkin';
import { color, esObjeto, exigirContraste, IMAGEN, NoVale, numero, opcional, sinVacios, VIDEO } from './lectura';

/** Las partes de la definición de una skin que tienen su manera de leerse. */

/**
 * El texto tiene que leerse (AA: 4,5) sobre el fondo y sobre las superficies, también el
 * tenue: con lo que cambia encima de la paleta `base` (la de la de serie).
 */
function comprobarContraste(paleta: Record<string, string>, base: Record<string, string>): void {
  const p: Record<string, string | undefined> = { ...base, ...paleta };
  exigirContraste(p.texto, p.fondo, 'El texto sobre el fondo');
  exigirContraste(p.texto, p.superficie, 'El texto sobre las superficies');
  exigirContraste(p.textoTenue, p.superficie, 'El texto tenue sobre las superficies');
}

export function leerPaleta(v: unknown, base: Record<string, string>): Record<string, string> | undefined {
  if (!esObjeto(v)) throw new NoVale('La paleta no vale.');
  const paleta: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(v)) {
    if (!(COLORES_SKIN as readonly string[]).includes(clave)) throw new NoVale(`La paleta no tiene el color «${clave}».`);
    if (valor !== undefined && valor !== null && valor !== '') paleta[clave] = color(valor, `El color «${clave}»`);
  }
  comprobarContraste(paleta, base);
  return Object.keys(paleta).length ? paleta : undefined;
}

const fecha = (v: unknown, que: string): string => {
  if (typeof v !== 'string' || !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) throw new NoVale(`${que}: tiene que ser una fecha como 12-24 (mes-día).`);
  return v;
};

export const leerTemporada = (t: Record<string, unknown>): DefinicionSkinDto['temporada'] => ({
  desde: fecha(t.desde, 'El principio de la temporada'),
  hasta: fecha(t.hasta, 'El final de la temporada'),
});

const extension = (archivo: string): string => archivo.slice(archivo.lastIndexOf('.') + 1);
const esVideo = (url: unknown): boolean => typeof url === 'string' && (VIDEO as string[]).includes(extension(url.split(/[?#]/)[0]));

/** El fondo: una imagen o un vídeo (sin tipo, el de su archivo), con su fotograma fijo y su velo. */
export function leerFondo(fo: Record<string, unknown>, { recurso }: Lectura): DefinicionSkinDto['fondo'] {
  const tipo = fo.tipo ?? (esVideo(fo.url) ? 'video' : 'imagen');
  if (tipo !== 'imagen' && tipo !== 'video') throw new NoVale('El fondo es una imagen o un vídeo.');
  const url = recurso(fo.url, 'El fondo', tipo === 'video' ? VIDEO : IMAGEN);
  const poster = opcional(fo.poster, (x) => recurso(x, 'El fotograma fijo del fondo', IMAGEN));
  const velo = opcional(fo.velo, (x) => numero(x, 'El velo del fondo', 0, 1));
  return { url, tipo, ...sinVacios({ poster, velo }) };
}

export const leerResplandor = (r: Record<string, unknown>): DefinicionSkinDto['resplandor'] => ({
  color: color(r.color, 'El color del resplandor'),
  intensidad: numero(r.intensidad, 'La intensidad del resplandor', 0, 1),
  latido: r.latido === true,
});

export const FUENTES = { titulos: letra('La fuente de los títulos'), rotulos: letra('La fuente de los rótulos') };

export const FICHA = {
  anverso: imagen('El anverso de las fichas'),
  anversoViajero: imagen('El anverso de las fichas de los viajeros'),
  reverso: imagen('El reverso de las fichas'),
  reversoMuerta: imagen('El reverso de las fichas de los muertos'),
  marco: imagen('El marco de las fichas'),
  sudario: imagen('El sudario'),
};

export const CAMARA = {
  marco: imagen('El marco de las cámaras'),
  corte: entre('El corte del marco de las cámaras', 1, 200),
  grosor: entre('El grosor del marco de las cámaras', 1, 40),
  borde: deColor('El borde de las cámaras'),
  aro: deColor('El aro al hablar'),
};

export const VELA = { cera: deColor('La cera de las velas'), llama: deColor('La llama de las velas') };

export const SONIDOS = {
  ambiente: sonido('El sonido de ambiente'),
  ambienteDia: sonido('El sonido de ambiente de día'),
  ambienteNoche: sonido('El sonido de ambiente de noche'),
  volumen: entre('El volumen del ambiente', 0, 1),
  gong: sonido('El sonido del gong'),
  voto: sonido('El sonido de cada voto'),
  sinVoto: sonido('El sonido de quien no vota'),
  cuentaAtras: sonido('El sonido de la cuenta atrás'),
};

/** Una mano propia: su imagen por gesto (los que falten, de la mano que elija cada uno). */
export const GESTOS: JuegoDeImagenes = { claves: FORMAS_MANO_SKIN, noVale: 'Las manos no valen.', noTiene: (c) => `La mano no tiene el gesto «${c}».`, que: (c) => `La mano «${c}»` };
const CIUDAD: JuegoDeImagenes = { claves: CAPAS_CIUDAD, noVale: 'La ciudad no vale.', noTiene: (c) => `La ciudad no tiene la capa «${c}».`, que: (c) => `La capa «${c}» de la ciudad` };
/** Una silla propia: sus imágenes por ángulo (los que falten, de la silla elegida). */
const SILLAS: JuegoDeImagenes = { claves: ANGULOS_SILLA, noVale: 'Las sillas no valen.', noTiene: (c) => `La silla no tiene el ángulo «${c}».`, que: (c) => `La silla vista desde «${c}»` };

function leerAudiodescripcion(a: unknown): NonNullable<DefinicionSkinDto['plaza']>['audiodescripcion'] {
  if (!esObjeto(a)) throw new NoVale('La audiodescripción de la ciudad no vale.');
  const error = (que: string) => `${que}: un texto de como mucho ${MAX_DESCRIPCION} caracteres.`;
  return sinVacios({ anochecer: texto(a.anochecer, error('Lo que se oye al anochecer')), amanecer: texto(a.amanecer, error('Lo que se oye al amanecer')) });
}

/** La plaza: la silla de los asientos libres (una de la sala o la suya), el halo y la ciudad del centro. */
export function leerPlaza(pl: Record<string, unknown>, { recurso }: Lectura): DefinicionSkinDto['plaza'] {
  return sinVacios({
    silla: unaDe(pl.silla, SILLAS_SKIN, `La silla tiene que ser una de estas: ${SILLAS_SKIN.join(', ')}.`),
    halo: opcional(pl.halo, (x) => color(x, 'El halo de la plaza')),
    sillas: opcional(pl.sillas, (x) => imagenesPorClave(x, SILLAS, recurso)),
    ciudad: opcional(pl.ciudad, (x) => imagenesPorClave(x, CIUDAD, recurso)),
    audiodescripcion: opcional(pl.audiodescripcion, leerAudiodescripcion),
  });
}

