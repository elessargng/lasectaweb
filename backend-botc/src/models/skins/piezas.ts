import type { FormatoArchivo } from '@lasecta/backend-comun/models/archivos';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import { ANGULOS_SILLA, CAPAS_CIUDAD, FORMAS_MANO_SKIN } from './catalogoDeSkin';
import { AUDIO, esObjeto, FUENTE, FUENTES_SALA, IMAGEN, NoVale, pieza, VIDEO, type Archivo, type Pieza } from './lectura';
import { PIEZAS_VENTANAS } from './ventanas';

/** Las piezas que son archivos (además de las capas del efecto propio, que van en una lista: ver nombreCapaPropia). */
export const PIEZAS: Pieza[] = [
  pieza(['fuentes', 'titulos'], 'fuentes/titulos', FUENTE),
  pieza(['fuentes', 'rotulos'], 'fuentes/rotulos', FUENTE),
  pieza(['fondo', 'url'], 'fondo', [...IMAGEN, ...VIDEO]),
  pieza(['fondo', 'poster'], 'fondo-poster', IMAGEN),
  pieza(['ficha', 'anverso'], 'ficha/anverso', IMAGEN),
  pieza(['ficha', 'anversoViajero'], 'ficha/anverso-viajero', IMAGEN),
  pieza(['ficha', 'reverso'], 'ficha/reverso', IMAGEN),
  pieza(['ficha', 'reversoMuerta'], 'ficha/reverso-muerta', IMAGEN),
  pieza(['ficha', 'marco'], 'ficha/marco', IMAGEN),
  pieza(['ficha', 'sudario'], 'ficha/sudario', IMAGEN),
  pieza(['camara', 'marco'], 'camara/marco', IMAGEN),
  ...ANGULOS_SILLA.map((a) => pieza(['plaza', 'sillas', a], `sillas/${a}`, IMAGEN)),
  ...CAPAS_CIUDAD.map((c) => pieza(['plaza', 'ciudad', c], `ciudad/${c}`, IMAGEN)),
  ...FORMAS_MANO_SKIN.map((g) => pieza(['manos', g], `manos/${g}`, IMAGEN)),
  pieza(['sonidos', 'ambiente'], 'sonidos/ambiente', AUDIO),
  pieza(['sonidos', 'ambienteDia'], 'sonidos/ambiente-dia', AUDIO),
  pieza(['sonidos', 'ambienteNoche'], 'sonidos/ambiente-noche', AUDIO),
  pieza(['sonidos', 'gong'], 'sonidos/gong', AUDIO),
  pieza(['sonidos', 'voto'], 'sonidos/voto', AUDIO),
  pieza(['sonidos', 'sinVoto'], 'sonidos/sin-voto', AUDIO),
  pieza(['sonidos', 'cuentaAtras'], 'sonidos/cuenta-atras', AUDIO),
  ...PIEZAS_VENTANAS,
];

/** El nombre que toma la imagen subida para una capa del efecto propio (efecto y capa, desde 1). */
export const nombreCapaPropia = (efecto: number, capa: number): string => `efectos/${efecto + 1}-${capa + 1}`;

/** Un archivo de la skin, relativo a su carpeta: carpetas y nombre en minúsculas, sin «..», con una extensión de esos formatos. */
export function esArchivoRelativo(v: unknown, formatos: FormatoArchivo[]): v is string {
  return typeof v === 'string' && new RegExp(`^(?:[a-z0-9_-]+/)*[a-z0-9_-]+(?:\\.[a-z0-9_-]+)*\\.(${formatos.join('|')})$`).test(v);
}

/** Los archivos de una skin guardada: relativos a ella. */
export const archivoRelativo: Archivo = (v, que, formatos) => {
  if (!esArchivoRelativo(v, formatos)) throw new NoVale(`${que}: tiene que ser un archivo de la carpeta de la skin (${formatos.join(', ')}).`);
  return v;
};

/** Lo que se hace con cada archivo: recibe su valor, el nombre fijo de su pieza y si lo es. */
type Cambio = (valor: string, pieza: { nombre: string; fija: boolean }) => string | undefined;

/** Todos los archivos que usa una skin (las fuentes de la sala no son archivos suyos). */
export function archivosDe(d: DefinicionSkinDto): string[] {
  const usados: string[] = [];
  mapearArchivos(d, (v) => {
    usados.push(v);
    return v;
  });
  return usados;
}

const leerRuta = (o: unknown, ruta: string[]): unknown => ruta.reduce<unknown>((x, k) => (esObjeto(x) ? x[k] : undefined), o);

/** El objeto donde va la última clave, creando (si `crear`) lo que falte por el camino; undefined si no se llega. */
function padreDe(o: Record<string, unknown>, camino: string[], crear: boolean): Record<string, unknown> | undefined {
  let x = o;
  for (const k of camino) {
    if (x[k] === undefined && crear) x[k] = {};
    if (!esObjeto(x[k])) return undefined;
    x = x[k] as Record<string, unknown>;
  }
  return x;
}

/** Pone (o, con undefined, quita) el valor en esa ruta, creando lo que falte por el camino. */
function escribirRuta(o: Record<string, unknown>, ruta: string[], valor: unknown): void {
  const padre = padreDe(o, ruta.slice(0, -1), valor !== undefined);
  if (!padre) return;
  const ultima = ruta[ruta.length - 1];
  if (valor === undefined) delete padre[ultima];
  else padre[ultima] = valor;
}

/** Sin los objetos que se han quedado vacíos. */
function sinObjetosVacios(o: Record<string, unknown>): Record<string, unknown> {
  const limpio: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (esObjeto(v)) {
      const dentro = sinObjetosVacios(v);
      if (Object.keys(dentro).length) limpio[k] = dentro;
    } else if (v !== undefined) limpio[k] = v;
  }
  return limpio;
}

/** Una pieza fija: su archivo (si lo tiene y no es una fuente de la sala), cambiado. */
function cambiarPieza(copia: Record<string, unknown>, p: Pieza, f: Cambio): void {
  const v = leerRuta(copia, p.ruta);
  if (typeof v !== 'string' || (p.formatos === FUENTE && (FUENTES_SALA as readonly string[]).includes(v))) return;
  escribirRuta(copia, p.ruta, f(v, { nombre: p.nombre, fija: true }));
}

/** Las capas del efecto propio: se nombran siempre en el yml, y no se pueden quitar. */
function cambiarCapasPropias(efectos: DefinicionSkinDto['efectos'], f: Cambio): void {
  efectos?.forEach((e, i) =>
    e.propio?.capas.forEach((c, j) => {
      c.imagen = f(c.imagen, { nombre: nombreCapaPropia(i, j), fija: false }) ?? c.imagen;
    }),
  );
}

/**
 * La definición con cada archivo cambiado por lo que diga `f` (undefined: lo quita),
 * que recibe también el nombre fijo de su pieza y si lo es (las capas del efecto propio,
 * no: se nombran siempre en el yml, y no se pueden quitar).
 */
export function mapearArchivos(d: DefinicionSkinDto, f: Cambio): DefinicionSkinDto {
  const copia = structuredClone(d) as Record<string, unknown>;
  for (const p of PIEZAS) cambiarPieza(copia, p, f);
  cambiarCapasPropias(copia.efectos as DefinicionSkinDto['efectos'], f);
  return sinObjetosVacios(copia) as DefinicionSkinDto;
}
