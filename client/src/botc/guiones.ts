import { useEffect, useMemo, useState } from 'react';
import { API_BOTC } from '../utils/api';
import { ESPANOL_LA_SECTA, IDIOMA_DEFECTO, INGLES_LA_SECTA, TRADUCCION_PROPIA } from '../utils/idiomasPersonajes';
import { useTraduccionPropia, type TraduccionPropia } from './traduccionPropia';

/**
 * Guiones de la sala, en el cliente: solo presentación. El servidor
 * (GuionService) interpreta los JSON, arma los guiones por defecto y los
 * resuelve con el catálogo de personajes y el orden de noche; aquí se pintan.
 */

/** Un personaje de un guion, como lo manda el servidor. */
export interface PersonajeDeGuion {
  id: string;
  nombre: string;
  /** Tipo de personaje, o 'desconocido' si no está en el catálogo. */
  tipo: string;
  habilidad: string;
  /** Ruta del icono (en nuestro servidor, /uploads/…, o https si es propio del guion). */
  icono: string | null;
  /**
   * El icono cuando es bueno o malvado (null si no lo hay). El de por defecto es
   * el de su alineamiento o, en los viajeros, neutral.
   */
  iconoBueno: string | null;
  iconoMalvado: string | null;
  recordatorioPrimeraNoche: string | null;
  recordatorioOtrasNoches: string | null;
  /** Los textos de sus fichas recordatorio (los suyos y, detrás, los globales), en el original. */
  recordatorios: string[];
  /** Altera la preparación de la partida (p. ej. el Barón). */
  preparacion: boolean;
  /** Puede ir repetido en la bolsa sin el Pope (p. ej. el Village Idiot). */
  repetible: boolean;
  conocido: boolean;
}

/**
 * Si su paso de las otras noches es por haber muerto él (el Ravenkeeper, el Sage,
 * el Farmer, el Barber, el Sweetheart…): su recordatorio original empieza por «If
 * the Ravenkeeper died tonight», «If the Sage was killed by the Demon», «If a
 * Farmer died tonight». Con la muerte aún por anunciar, se despierta (o actúa por
 * él el narrador). No vale «If the Grandmother's grandchild was killed»: es otro.
 */
export function actuaAlMorir(p: PersonajeDeGuion): boolean {
  return /^\s*if (?:the|a|an)\s+[^:.,'’]*?\b(?:died|dies|was killed|is killed)\b/i.test(p.recordatorioOtrasNoches ?? '');
}

/** El guion de la sala, ya resuelto por el servidor. */
export interface GuionResuelto {
  nombre: string;
  autor: string | null;
  /** La edición oficial si es uno de los guiones por defecto; null si se ha importado. */
  edicion: string | null;
  /** En el orden del guion. */
  personajes: PersonajeDeGuion[];
  /** Ids de los que se despiertan cada noche, en orden. */
  primeraNoche: string[];
  otrasNoches: string[];
  /** Los legendarios y lóricos del catálogo que no trae el guion (para ponerlos como NPCs). */
  npcs?: PersonajeDeGuion[];
  /** Los viajeros del catálogo que no trae el guion (se ponen en fichas o en la bolsa). */
  viajeros?: PersonajeDeGuion[];
  /** Las reglas propias del guion (las del Bootlegger), una por línea. */
  bootlegger?: string[];
  /** Las reglas del Djinn entre personajes del guion (ids del catálogo). */
  djinn?: ReglaDjinn[];
}

/** Una regla del Djinn: cómo cambian dos personajes cuando están en el mismo guion. */
export interface ReglaDjinn {
  personajes: [string, string];
  texto: string;
}

/** Una regla del Djinn lista para pintar, con sus dos personajes. */
export interface ReglaDjinnMostrada {
  personajes: [PersonajeMostrado, PersonajeMostrado];
  texto: string;
}

/** Un guion por defecto que se puede elegir. */
export interface GuionPredeterminado {
  id: string;
  nombre: string;
  autor: string | null;
}

/**
 * El aspecto de cada edición oficial: el color de su título (el de su logo; el de
 * Bad Moon Rising, rgb(236 152 52), algo más tostado: sobre el pergamino de la
 * cartela de la cabecera se leía a 1,8:1) y su
 * hoja (copias locales de las de botc.app, public/hoja*.webp, todas con el lomo en
 * el mismo sitio) con el color del lomo por si tarda en cargar. Los guiones
 * importados, la de Trouble Brewing.
 */
const EDICIONES: Record<string, { color: string; hoja: string; lomo: string }> = {
  troublebrewing: { color: 'rgb(171 13 39)', hoja: '/hoja.webp', lomo: '#7d1820' },
  badmoonrising: { color: 'rgb(176 98 16)', hoja: '/hoja-badmoonrising.webp', lomo: '#9a4f0c' },
  sectsviolets: { color: 'rgb(141 87 170)', hoja: '/hoja-sectsviolets.webp', lomo: '#3a1a4a' },
};
export const aspectoDeGuion = (g: { edicion: string | null }) =>
  (g.edicion && EDICIONES[g.edicion]) || null;

/**
 * La versión con que acaba el nombre de un guion: «Alpha08d», «v2», «Beta 3», «1.4.2»
 * (sin ella, todo es nombre). Un número suelto («Catfishing 11») no es versión.
 */
const VERSION = /^(.*\S)\s+((?:v|ver\.?|versi[oó]n|alpha|alfa|beta|rc)\s?\d[\w.-]*|v?\d+(?:\.\d+)+[a-z]?)$/i;
export function nombreYVersion(nombre: string): { nombre: string; version: string | null } {
  const m = VERSION.exec(nombre.trim());
  return m ? { nombre: m[1], version: m[2] } : { nombre, version: null };
}

/**
 * El `lang` del nombre de un guion por defecto, para el lector de pantalla: los de la
 * casa van en castellano (sin `lang`); el resto, en inglés.
 */
const EN_CASTELLANO = ['troublebrewing', 'badmoonrising', 'sectsviolets'];
export const langDeGuion = (id: string | undefined) => (id && EN_CASTELLANO.includes(id) ? undefined : 'en');

/** «Catfishing by Emily» (los de la casa, sin autor: solo el nombre). */
export const tituloDeGuion = (g: { nombre: string; autor: string | null }) =>
  g.autor ? `${g.nombre} by ${g.autor}` : g.nombre;

/** Los tipos, en el orden en que salen en la hoja, con su nombre. */
const TIPOS: { tipo: string; titulo: string }[] = [
  { tipo: 'townsfolk', titulo: 'Aldeanos' },
  { tipo: 'outsider', titulo: 'Forasteros' },
  { tipo: 'minion', titulo: 'Esbirros' },
  { tipo: 'demon', titulo: 'Demonios' },
  { tipo: 'traveller', titulo: 'Viajeros' },
  { tipo: 'fabled', titulo: 'Legendarios' },
  { tipo: 'loric', titulo: 'Lóricos' },
];

/** Los personajes agrupados por tipo para pintarlos (aldeanos, forasteros…); los desconocidos al final. */
/** El tipo de un personaje, en singular: «Aldeano», «Esbirro»… */
const TIPO_SINGULAR: Record<string, string> = {
  townsfolk: 'Aldeano',
  outsider: 'Forastero',
  minion: 'Esbirro',
  demon: 'Demonio',
  traveller: 'Viajero',
  fabled: 'Legendario',
  loric: 'Lórico',
};
export const nombreDeTipo = (tipo: string) => TIPO_SINGULAR[tipo] ?? tipo;

export function porTipos<P extends { tipo: string }>(personajes: P[]): { titulo: string; personajes: P[] }[] {
  const grupos = TIPOS.map(({ tipo, titulo }) => ({ titulo, personajes: personajes.filter((p) => p.tipo === tipo) }));
  const otros = personajes.filter((p) => !TIPOS.some((t) => t.tipo === p.tipo));
  return [...grupos, { titulo: 'Sin identificar', personajes: otros }].filter((g) => g.personajes.length > 0);
}

/** Los personajes de una noche, en su orden (el servidor manda los ids). */
export function personajesDeNoche<P extends { id: string }>(
  guion: GuionResuelto,
  personajes: P[],
  noche: 'primera' | 'otras',
): P[] {
  const porId = new Map(personajes.map((p) => [p.id, p]));
  const ids = noche === 'primera' ? guion.primeraNoche : guion.otrasNoches;
  return ids.map((id) => porId.get(id)).filter((p): p is P => !!p);
}

/** Un idioma en el que se pueden ver los personajes (un paquete de traducción). */
export interface Idioma {
  id: string;
  nombre: string;
  /** Código para `lang` («es», «ca»…). */
  codigo: string;
  /** Tiene los textos en masculino y en femenino («jugadores» o «jugadoras»). */
  tieneGeneros: boolean;
}

/** Género de los textos, en los idiomas que lo distinguen. */
export type Genero = 'masculino' | 'femenino';

/** Lo que cambia de un personaje en otro idioma; null lo que no está traducido. */
export interface TraduccionPersonaje {
  personajeId: string;
  nombre: string | null;
  habilidad: string | null;
  recordatorios: string | null;
  recordatoriosGlobales: string | null;
  recordatorioPrimeraNoche: string | null;
  recordatorioOtrasNoches: string | null;
}

/** Las traducciones de un idioma, por personaje. */
export interface TraduccionesDeIdioma {
  idioma: Idioma;
  porPersonaje: Map<string, TraduccionPersonaje>;
  /** Donde se busca lo que este no traduzca, antes de caer en el original (la base de una traducción propia). */
  base?: TraduccionesDeIdioma | null;
}

/** El original de los personajes, en inglés: no hace falta pedirlo. No se ofrece: es lo que se ve si falta una traducción. */
export const IDIOMA_ORIGINAL: Idioma = { id: 'en', nombre: 'English', codigo: 'en', tieneGeneros: false };

/** Un texto con el idioma en que está (para su `lang`). */
export interface Texto {
  texto: string;
  lang: string;
}

/** Un personaje listo para pintar: el nombre en un idioma y las descripciones en otro (o el mismo). */
export interface PersonajeMostrado {
  id: string;
  tipo: string;
  icono: string | null;
  /** El icono cuando es bueno o malvado (null si no lo hay). */
  iconoBueno: string | null;
  iconoMalvado: string | null;
  /** Altera la preparación de la partida. */
  preparacion: boolean;
  /** Puede ir repetido en la bolsa sin el Pope. */
  repetible: boolean;
  nombre: Texto;
  habilidad: Texto;
  primeraNoche: Texto | null;
  otrasNoches: Texto | null;
  /** Los textos de sus fichas recordatorio, en el idioma de los nombres (en el orden del guion). */
  recordatorios: Texto[];
}

/** El catálogo y las traducciones dan los recordatorios separados por comas. */
const listaRecordatorios = (texto: string | null) =>
  (texto ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

/**
 * Los recordatorios de un personaje en un idioma: los traducidos si los hay y
 * cuadran con el original (los mismos), uno a uno; si no, el original.
 */
function recordatoriosEn(p: PersonajeDeGuion, traducciones: TraduccionesDeIdioma | null): Texto[] {
  // (?? []: por si el servidor aún no los manda)
  const originales = p.recordatorios ?? [];
  for (let en = traducciones; en; en = en.base ?? null) {
    const t = en.porPersonaje.get(p.id);
    const traducidos = t ? [...listaRecordatorios(t.recordatorios), ...listaRecordatorios(t.recordatoriosGlobales)] : [];
    if (traducidos.length > 0 && traducidos.length === originales.length) return traducidos.map((texto) => ({ texto, lang: en.idioma.codigo }));
  }
  return originales.map((original) => ({ texto: original, lang: IDIOMA_ORIGINAL.codigo }));
}

/**
 * Los personajes del guion con los nombres en un idioma y las descripciones
 * en otro. Lo que no esté traducido (o los personajes propios del guion) se
 * queda en el original.
 */
export function mostrarPersonajes(
  personajes: PersonajeDeGuion[],
  nombres: TraduccionesDeIdioma | null,
  descripciones: TraduccionesDeIdioma | null,
): PersonajeMostrado[] {
  const elegir = (
    id: string,
    original: string | null,
    traducciones: TraduccionesDeIdioma | null,
    campo: 'nombre' | 'habilidad' | 'recordatorioPrimeraNoche' | 'recordatorioOtrasNoches',
  ): Texto | null => {
    // En el idioma elegido o, lo que no traiga, en su base (cada texto con el `lang` de donde sale)
    for (let en = traducciones; en; en = en.base ?? null) {
      const traducido = en.porPersonaje.get(id)?.[campo];
      if (traducido) return { texto: traducido, lang: en.idioma.codigo };
    }
    return original ? { texto: original, lang: IDIOMA_ORIGINAL.codigo } : null;
  };
  return personajes.map((p) => ({
    id: p.id,
    tipo: p.tipo,
    icono: p.icono,
    iconoBueno: p.iconoBueno,
    iconoMalvado: p.iconoMalvado,
    preparacion: !!p.preparacion,
    // (!!: por si el servidor aún no lo manda)
    repetible: !!p.repetible,
    nombre: elegir(p.id, p.nombre, nombres, 'nombre') ?? { texto: p.id, lang: IDIOMA_ORIGINAL.codigo },
    habilidad: elegir(p.id, p.habilidad, descripciones, 'habilidad') ?? { texto: '', lang: IDIOMA_ORIGINAL.codigo },
    primeraNoche: elegir(p.id, p.recordatorioPrimeraNoche, descripciones, 'recordatorioPrimeraNoche'),
    otrasNoches: elegir(p.id, p.recordatorioOtrasNoches, descripciones, 'recordatorioOtrasNoches'),
    // Los recordatorios son rótulos, como los nombres: en su idioma
    recordatorios: recordatoriosEn(p, nombres),
  }));
}

/** Las dos versiones de La Secta, como las da el servidor: lo que se ofrece mientras llega su lista (o si falla). */
const IDIOMAS_LA_SECTA: Idioma[] = [
  { id: ESPANOL_LA_SECTA, nombre: 'Español (La Secta)', codigo: 'es', tieneGeneros: false },
  { id: INGLES_LA_SECTA, nombre: 'English (La Secta)', codigo: 'en', tieneGeneros: false },
];

let predeterminadosCache: Promise<GuionPredeterminado[]> | null = null;

/** Los guiones por defecto (se piden una vez por página). */
export function usePredeterminados(): GuionPredeterminado[] | null {
  const [lista, setLista] = useState<GuionPredeterminado[] | null>(null);
  useEffect(() => {
    predeterminadosCache ??= fetch(`${API_BOTC}/guiones/predeterminados`)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => {
        predeterminadosCache = null; // se reintentará la próxima vez
        return [];
      });
    let vigente = true;
    predeterminadosCache.then((l) => vigente && setLista(l));
    return () => {
      vigente = false;
    };
  }, []);
  return lista;
}

let idiomasCache: Promise<Idioma[]> | null = null;

/** Los idiomas disponibles (se piden una vez por página); mientras, o si fallan, los de siempre. */
export function useIdiomas(): Idioma[] {
  const propia = useTraduccionPropia();
  const [lista, setLista] = useState<Idioma[]>(IDIOMAS_LA_SECTA);
  useEffect(() => {
    idiomasCache ??= fetch(`${API_BOTC}/idiomas`)
      .then((r) => (r.ok ? (r.json() as Promise<Idioma[]>) : Promise.reject(new Error(String(r.status)))))
      .catch(() => {
        idiomasCache = null; // se reintentará la próxima vez
        return IDIOMAS_LA_SECTA;
      });
    let vigente = true;
    idiomasCache.then((l) => vigente && setLista(l));
    return () => {
      vigente = false;
    };
  }, []);
  return propia ? [...lista, idiomaPropio(propia)] : lista;
}

/** La traducción propia como un idioma más de la lista: «Mi traducción (propia)». */
const idiomaPropio = (t: TraduccionPropia): Idioma => ({ id: TRADUCCION_PROPIA, nombre: `${t.nombre} (propia)`, codigo: t.codigo, tieneGeneros: false });

/** La traducción propia sobre su base ya cargada (null mientras llega, o si es el original). */
const sobreSuBase = (t: TraduccionPropia, base: TraduccionesDeIdioma | null): TraduccionesDeIdioma => ({
  idioma: idiomaPropio(t),
  porPersonaje: new Map(t.personajes.map((p) => [p.personajeId, p])),
  base,
});

/** Traducciones ya cargadas y peticiones en curso, por idioma y género (una vez por página cada una). */
const traduccionesCargadas = new Map<string, TraduccionesDeIdioma>();
const traduccionesPedidas = new Map<string, Promise<void>>();
const claveTraducciones = (id: string, genero: Genero) => `${id}:${genero}`;

function pedirTraducciones(id: string, genero: Genero): Promise<void> {
  const clave = claveTraducciones(id, genero);
  let peticion = traduccionesPedidas.get(clave);
  if (!peticion) {
    peticion = fetch(`${API_BOTC}/idiomas/${encodeURIComponent(id)}/traducciones?genero=${genero}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { idioma: Idioma; traducciones: TraduccionPersonaje[] }) => {
        traduccionesCargadas.set(clave, {
          idioma: d.idioma,
          porPersonaje: new Map(d.traducciones.map((t) => [t.personajeId, t])),
        });
      })
      .catch(() => {
        traduccionesPedidas.delete(clave); // se reintentará la próxima vez
      });
    traduccionesPedidas.set(clave, peticion);
  }
  return peticion;
}

/**
 * Las traducciones de un idioma (en ese género, si los distingue); null para
 * el original, mientras se cargan o si no existe.
 */
export function useTraducciones(elegido: string, genero: Genero): TraduccionesDeIdioma | null {
  const [, setCargadas] = useState(0);
  // La propia se ve sobre su base, que es lo que se pide al servidor; si se eligió y ya no está (otro navegador), el de entrada
  const propia = useTraduccionPropia();
  const esPropia = elegido === TRADUCCION_PROPIA;
  const id = esPropia ? (propia?.base ?? IDIOMA_DEFECTO) : elegido;
  const clave = claveTraducciones(id, genero);
  useEffect(() => {
    if (id === IDIOMA_ORIGINAL.id || traduccionesCargadas.has(clave)) return;
    let vigente = true;
    pedirTraducciones(id, genero).then(() => vigente && setCargadas((n) => n + 1));
    return () => {
      vigente = false;
    };
  }, [id, genero, clave]);
  const cargadas = traduccionesCargadas.get(clave) ?? null;
  return useMemo(() => (esPropia && propia ? sobreSuBase(propia, cargadas) : cargadas), [esPropia, propia, cargadas]);
}
