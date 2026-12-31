import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import { campos, imagenesPorClave, MAX_DESCRIPCION, parte, siONo, texto, unaDe, type Lectura } from './camposDeSkin';
import { MANOS_SKIN } from './catalogoDeSkin';
import { esObjeto, NoVale, opcional, sinVacios, type Archivo } from './lectura';
import { leerEfectos } from './leerEfectos';
import { CAMARA, FICHA, FUENTES, GESTOS, leerFondo, leerPaleta, leerPlaza, leerResplandor, leerTemporada, SONIDOS, VELA } from './partesDeSkin';
import { archivoRelativo } from './piezas';
import { leerVentanas } from './ventanas';

/** Cuánto puede ocupar la definición entera. */
const MAX_DEFINICION = 16 * 1024;

/** Cada parte de la definición (en el orden en que se guarda): cómo se lee. */
const PARTES: { [K in keyof DefinicionSkinDto]-?: (v: unknown, lectura: Lectura) => DefinicionSkinDto[K] } = {
  descripcion: (v) => texto(v, `La descripción puede tener como mucho ${MAX_DESCRIPCION} caracteres.`),
  temporada: parte('temporada', leerTemporada),
  paleta: (v, { paletaBase }) => opcional(v, (x) => leerPaleta(x, paletaBase)),
  fuentes: parte('fuentes', (f, { recurso }) => campos(f, FUENTES, recurso)),
  fondo: parte('fondo', leerFondo),
  efectos: (v, { recurso }) => opcional(v, (x) => leerEfectos(x, recurso)),
  sinCielo: (v) => siONo(v, 'Quitar el cielo estrellado: sí o no.'),
  resplandor: parte('resplandor', leerResplandor),
  ficha: parte('ficha', (fi, { recurso }) => campos(fi, FICHA, recurso)),
  camara: parte('camara', (c, { recurso }) => campos(c, CAMARA, recurso)),
  plaza: parte('plaza', leerPlaza),
  vela: parte('vela', (ve, { recurso }) => campos(ve, VELA, recurso)),
  mano: (v) => unaDe(v, MANOS_SKIN, `La mano tiene que ser una de estas: ${MANOS_SKIN.join(', ')}.`),
  manos: (v, { recurso }) => opcional(v, (x) => imagenesPorClave(x, GESTOS, recurso)),
  sonidos: parte('sonidos', (s, { recurso }) => campos(s, SONIDOS, recurso)),
  ventanas: (v, { recurso }) => opcional(v, (x) => leerVentanas(x, recurso)),
};

const CONOCIDAS = Object.keys(PARTES);

/** La definición, parte a parte: lo que no se conoce, no vale; lo que no viene, no se guarda. */
function leerDefinicion(v: Record<string, unknown>, lectura: Lectura): DefinicionSkinDto {
  const otra = Object.keys(v).find((k) => !CONOCIDAS.includes(k));
  if (otra) throw new NoVale(`Una skin no tiene «${otra}».`);
  const leidas = Object.entries(PARTES).map(([clave, leer]) => [clave, leer(v[clave], lectura)]);
  return (sinVacios(Object.fromEntries(leidas)) ?? {}) as DefinicionSkinDto;
}

type Preparada = { definicion: DefinicionSkinDto; json: string } | { error: string };

function conJson(definicion: DefinicionSkinDto): Preparada {
  const json = JSON.stringify(definicion);
  return json.length > MAX_DEFINICION ? { error: 'La definición de la skin es demasiado grande.' } : { definicion, json };
}

/**
 * La definición limpia (solo lo que vale, sin vacíos) y en JSON, o por qué no vale. Los
 * archivos, como los da `recurso`: por defecto, relativos a la skin. El contraste del
 * texto se mide con su paleta encima de `paletaBase` (la de la de serie).
 */
export function prepararDefinicion(valor: unknown, recurso: Archivo = archivoRelativo, paletaBase: Record<string, string> = {}): Preparada {
  if (!esObjeto(valor)) return { error: 'La definición de la skin no vale.' };
  try {
    return conJson(leerDefinicion(valor, { recurso, paletaBase }));
  } catch (e) {
    if (e instanceof NoVale) return { error: e.message };
    throw e;
  }
}
