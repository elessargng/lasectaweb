import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import type { ReglaDjinnDto } from '../../dto/catalogo/ReglaDjinnDto';
import type { GuionImportado } from './GuionImportado';
import type { GuionPredeterminado } from './GuionPredeterminado';
import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import type { PersonajeDeGuion } from './PersonajeDeGuion';
import { deCatalogo, propio, type ConOrden } from './personajesDeGuion';
import { TIPOS_NPC } from './TipoPersonaje';

/**
 * Los guiones por defecto: las tres ediciones base, con sus aldeanos, forasteros,
 * esbirros y demonios, y los que son una lista fija de personajes de varias
 * ediciones (`personajes`, como No Greater Joy, para 5 o 6 jugadores).
 */
export const PREDETERMINADOS: (GuionPredeterminado & { personajes?: readonly string[] })[] = [
  { id: 'troublebrewing', nombre: 'Trouble Brewing', autor: 'Steven Medway' },
  { id: 'badmoonrising', nombre: 'Bad Moon Rising', autor: 'Steven Medway' },
  { id: 'sectsviolets', nombre: 'Sects & Violets', autor: 'Steven Medway' },
  {
    id: 'nogreaterjoy',
    nombre: 'No Greater Joy',
    autor: 'Steven Medway',
    personajes: ['investigator', 'clockmaker', 'empath', 'chambermaid', 'artist', 'sage', 'drunk', 'klutz', 'scarletwoman', 'baron', 'imp'],
  },
];
export const TIPOS_BASE = ['townsfolk', 'outsider', 'minion', 'demon'] as const;

export { listaRecordatorios } from './personajesDeGuion';

/** Los guiones por defecto, sin su lista de personajes. */
export function guionesPredeterminados(): GuionPredeterminado[] {
  return PREDETERMINADOS.map(({ id, nombre, autor }) => ({ id, nombre, autor }));
}

/** Los ids de los personajes de un guion por defecto que hay en el catálogo; los de lista fija, en su orden. */
export function entradasDelPredeterminado(guion: (typeof PREDETERMINADOS)[number], encontrados: PersonajeDto[]): string[] {
  const entradas = encontrados.map((p) => p.id);
  if (guion.personajes) entradas.sort((a, b) => guion.personajes!.indexOf(a) - guion.personajes!.indexOf(b));
  return entradas;
}

/** Lo que hay en el catálogo para resolver un guion: sus personajes por id, todos, y las reglas del Djinn de sus pares. */
interface DatosDelCatalogo {
  delCatalogo: Map<string, PersonajeDto>;
  catalogo: PersonajeDto[];
  djinn: ReglaDjinnDto[];
}

/** Quiénes despiertan esa noche, en su orden. */
const ordenDeNoche = (conOrden: ConOrden[], cual: 'primera' | 'otras'): string[] =>
  conOrden
    .filter((p) => p.orden[cual] !== null)
    .sort((a, b) => a.orden[cual]! - b.orden[cual]!)
    .map((p) => p.personaje.id);

/** Los legendarios y lóricos del catálogo que no trae el guion (por tipo y nombre). */
const npcsDe = (resto: PersonajeDto[]): PersonajeDeGuion[] =>
  resto
    .filter((p) => TIPOS_NPC.includes(p.tipo))
    .sort((a, b) => TIPOS_NPC.indexOf(a.tipo) - TIPOS_NPC.indexOf(b.tipo) || a.nombre.localeCompare(b.nombre))
    .map((p) => deCatalogo(p.id, p).personaje);

/** Los viajeros que no trae (por nombre). */
const viajerosDe = (resto: PersonajeDto[]): PersonajeDeGuion[] =>
  resto.filter((p) => p.tipo === 'traveller').sort((a, b) => a.nombre.localeCompare(b.nombre)).map((p) => deCatalogo(p.id, p).personaje);

/**
 * Un guion resuelto: sus personajes con sus datos (del catálogo o propios), el orden
 * de cada noche, los legendarios, lóricos y viajeros del catálogo que no trae, y las
 * reglas del Djinn de sus pares.
 */
export function resolverGuion(guion: GuionImportado, edicion: string | null, datos: DatosDelCatalogo): GuionResueltoDto {
  const conOrden = guion.entradas.map((e) => (typeof e === 'string' ? deCatalogo(e, datos.delCatalogo.get(e)) : propio(e)));
  const personajes = conOrden.map((p) => p.personaje);
  const enGuion = new Set(personajes.map((p) => p.id));
  const resto = datos.catalogo.filter((p) => !enGuion.has(p.id));
  const noches = { primeraNoche: ordenDeNoche(conOrden, 'primera'), otrasNoches: ordenDeNoche(conOrden, 'otras') };
  const delGuion = { nombre: guion.nombre, autor: guion.autor, edicion, personajes, ...noches };
  return { ...delGuion, npcs: npcsDe(resto), viajeros: viajerosDe(resto), bootlegger: guion.bootlegger, fondo: guion.fondo, djinn: datos.djinn };
}
