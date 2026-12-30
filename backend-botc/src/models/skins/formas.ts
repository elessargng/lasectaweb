import { color, esObjeto, fuente, ICONO, IMAGEN, NoVale, numero, opcional, sinVacios, type Archivo } from './lectura';

/**
 * Las formas con que se describen las ventanas de una skin: cada parte, con sus campos y
 * cómo se lee cada uno; lo que no se conoce, no vale.
 */

/** Cómo se lee un campo: su valor, lo que se dice si no vale (`que`) y cómo se comprueban sus archivos. */
export type Lector = (v: unknown, que: string, recurso: Archivo) => unknown;
/** Una parte: cada campo, con su nombre para los errores y cómo se lee. */
type Forma = Record<string, [string, Lector]>;

export const COLOR: Lector = (v, que) => color(v, que);
export const GIRO: Lector = (v, que) => numero(v, que, -5, 5);
export const px = (min: number, max: number): Lector => (v, que) => numero(v, que, min, max);
export const ARCHIVO_ICONO: Lector = (v, que, recurso) => recurso(v, que, ICONO);
export const ARCHIVO_IMAGEN: Lector = (v, que, recurso) => recurso(v, que, IMAGEN);
export const LETRA: Lector = (v, que, recurso) => fuente(v, que, recurso);

export const SI_NO: Lector = (v, que) => {
  if (typeof v !== 'boolean') throw new NoVale(`${que}: sí o no.`);
  return v || undefined;
};

export const unaDe = (opciones: readonly string[]): Lector => (v, que) => {
  if (!opciones.includes(v as string)) throw new NoVale(`${que}: tiene que ser una de estas: ${opciones.join(', ')}.`);
  return v;
};

/** Una parte con sus campos: cada uno, si viene, leído a su manera; sin los que faltan. */
export const parte = (forma: Forma): Lector => (v, que, recurso) => {
  if (!esObjeto(v)) throw new NoVale(`${que}: no vale.`);
  const otro = Object.keys(v).find((k) => !(k in forma));
  if (otro) throw new NoVale(`${que}: no tiene «${otro}».`);
  const leidos = Object.entries(forma).map(([k, [nombre, leer]]) => [k, opcional(v[k], (x) => leer(x, `${que}, ${nombre}`, recurso))]);
  return sinVacios(Object.fromEntries(leidos));
};

/** Una parte con una entrada por clave conocida (un tipo, una pestaña), cada una leída igual. */
export const porClave = (claves: readonly string[], leer: Lector): Lector => (v, que, recurso) =>
  parte(Object.fromEntries(claves.map((c) => [c, [`«${c}»`, leer]])))(v, que, recurso);
