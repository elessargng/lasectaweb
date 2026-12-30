import { normalizarIdPersonaje } from '../personajes/idPersonaje';
import { GuionInvalidoError } from './GuionInvalidoError';
import { Despertar } from './Despertar';
import { GuionImportado } from './GuionImportado';
import { ESPECIAL_REPETIBLE } from './Personaje';
import { PersonajePropio } from './PersonajePropio';
import { TIPOS_PERSONAJE, TipoPersonaje } from './TipoPersonaje';


const MAX_TEXTO = 300 * 1024;
const MAX_ENTRADAS = 300;

const texto = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max ? v.trim() : null;
const orden = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 10000 ? v : null);
const despertar = (o: unknown, r: unknown): Despertar => ({ orden: orden(o), recordatorio: texto(r, 600) });
/** Una lista de textos cortos (los recordatorios): lo que no sea texto se ignora. */
const textos = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => texto(x, 60)).filter((x): x is string => !!x).slice(0, 20) : [];

/** Si en su «special» (una lista de {name, type}) está el que lo deja ir repetido en la bolsa. */
const repetible = (special: unknown): boolean =>
  Array.isArray(special) && special.some((s) => (s as { name?: unknown } | null)?.name === ESPECIAL_REPETIBLE);

/**
 * Una dirección de imagen que viene de fuera: solo https y sin lo que rompería
 * el CSS donde se pone (comillas, paréntesis, espacios); si no, null.
 */
const imagenHttps = (v: unknown): string | null => {
  const url = texto(v, 400);
  return url && /^https:\/\/[^\s"'()\\<>]+$/.test(url) ? url : null;
};

/**
 * Los iconos de un personaje propio según «image» (una dirección o una lista): con
 * lista, la primera es la de su alineamiento de siempre y la segunda la del otro;
 * en los viajeros, la primera es la neutral, la segunda la buena y la tercera la
 * malvada (como en el editor de guiones de Blood on the Clocktower).
 */
function iconos(image: unknown, tipo: TipoPersonaje): Pick<PersonajePropio, 'icono' | 'iconoBueno' | 'iconoMalvado'> {
  const lista = (Array.isArray(image) ? image : [image]).slice(0, 3).map(imagenHttps);
  const [primera = null, segunda = null, tercera = null] = lista;
  if (tipo === 'traveller') return { icono: primera, iconoBueno: segunda, iconoMalvado: tercera };
  if (tipo === 'minion' || tipo === 'demon') return { icono: primera, iconoBueno: segunda, iconoMalvado: null };
  if (tipo === 'townsfolk' || tipo === 'outsider') return { icono: primera, iconoBueno: null, iconoMalvado: segunda };
  return { icono: primera, iconoBueno: null, iconoMalvado: null };
}

/** Un personaje propio del guion (con nombre, equipo y habilidad), o null si le falta algo. Solo imágenes https: el JSON viene de fuera. */
function personajePropio(e: Record<string, unknown>): PersonajePropio | null {
  const [nombre, habilidad] = [texto(e.name, 60), texto(e.ability, 600)];
  const tipo = typeof e.team === 'string' && TIPOS_PERSONAJE.includes(e.team as TipoPersonaje) ? (e.team as TipoPersonaje) : null;
  const id = typeof e.id === 'string' ? normalizarIdPersonaje(e.id).slice(0, 60) : '';
  if (!id || !nombre || !habilidad || !tipo) return null;
  const noches = { primeraNoche: despertar(e.firstNight, e.firstNightReminder), otrasNoches: despertar(e.otherNight, e.otherNightReminder) };
  const recordatorios = [...textos(e.reminders), ...textos(e.remindersGlobal)];
  return { id, nombre, tipo, habilidad, ...iconos(e.image, tipo), ...noches, preparacion: e.setup === true, repetible: repetible(e.special), recordatorios };
}

function jsonDe(contenido: string): unknown {
  try {
    return JSON.parse(contenido);
  } catch {
    throw new GuionInvalidoError('El archivo no es un JSON válido.');
  }
}

/** La lista que trae el archivo, o por qué no vale. */
function listaDe(contenido: unknown): unknown[] {
  if (typeof contenido !== 'string' || contenido.length === 0) throw new GuionInvalidoError('El guion está vacío.');
  if (contenido.length > MAX_TEXTO) throw new GuionInvalidoError('El archivo del guion es demasiado grande.');
  const datos = jsonDe(contenido);
  if (!Array.isArray(datos)) throw new GuionInvalidoError('El guion tiene que ser una lista de personajes.');
  return datos;
}

const esMeta = (e: unknown): e is Record<string, unknown> => !!e && typeof e === 'object' && (e as { id?: unknown }).id === '_meta';

/** Lo que dice el «_meta»: el nombre, el autor, las reglas del Bootlegger (una lista de textos, o uno solo) y el fondo. */
function leerMeta(e: Record<string, unknown>): Pick<GuionImportado, 'autor' | 'bootlegger' | 'fondo'> & { nombre: string | null } {
  const reglas = Array.isArray(e.bootlegger) ? e.bootlegger : [e.bootlegger];
  const bootlegger = reglas.map((r) => texto(r, 600)).filter((r): r is string => !!r).slice(0, 20);
  return { nombre: texto(e.name, 100), autor: texto(e.author, 100), bootlegger, fondo: imagenHttps(e.background) };
}

/** La entrada de un elemento: su id (del catálogo), un personaje propio (si trae nombre o habilidad), o null si no dice nada. */
function entradaDe(elemento: unknown): GuionImportado['entradas'][number] | null {
  if (typeof elemento === 'string') return normalizarIdPersonaje(elemento) || null;
  const e = elemento as Record<string, unknown>;
  if (!e || typeof e.id !== 'string') return null;
  if (e.name === undefined && e.ability === undefined) return normalizarIdPersonaje(e.id) || null;
  const propio = personajePropio(e);
  if (!propio) throw new GuionInvalidoError(`El personaje propio «${String(e.id).slice(0, 30)}» está incompleto.`);
  return propio;
}

/**
 * Lee un guion en el formato del editor de guiones de Blood on the Clocktower:
 * una lista con un primer elemento {"id": "_meta", "name", "author"} y los
 * personajes, como texto ("washerwoman") o como objeto ({"id": "washerwoman"}).
 * Un objeto con nombre, equipo y habilidad es un personaje propio del guion.
 *
 * Solo interpreta y valida el formato; no consulta el catálogo.
 */
export function leerGuionJson(contenido: unknown, nombrePorDefecto = 'Guion'): GuionImportado {
  const datos = listaDe(contenido);
  const entradas = datos.filter((e) => !esMeta(e)).flatMap<GuionImportado['entradas'][number]>((e) => entradaDe(e) ?? []);
  if (entradas.length === 0) throw new GuionInvalidoError('El guion no tiene personajes.');
  if (entradas.length > MAX_ENTRADAS) throw new GuionInvalidoError(`Un guion no puede tener más de ${MAX_ENTRADAS} personajes.`);
  const metas = datos.filter(esMeta).map(leerMeta);
  const nombre = metas.reduce((n, m) => m.nombre ?? n, texto(nombrePorDefecto, 100) ?? 'Guion');
  const ultima = metas[metas.length - 1];
  return { nombre, autor: ultima?.autor ?? null, entradas, bootlegger: ultima?.bootlegger ?? [], fondo: ultima?.fondo ?? null };
}
