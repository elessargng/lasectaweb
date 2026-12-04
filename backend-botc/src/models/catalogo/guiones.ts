import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import type { ReglaDjinnDto } from '../../dto/catalogo/ReglaDjinnDto';
import type { GuionImportado } from './GuionImportado';
import type { GuionPredeterminado } from './GuionPredeterminado';
import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import { ESPECIAL_REPETIBLE } from './Personaje';
import type { PersonajeDeGuion } from './PersonajeDeGuion';
import type { PersonajePropio } from './PersonajePropio';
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

/**
 * Un guion resuelto: sus personajes con sus datos (del catálogo o propios), el orden
 * de cada noche, los legendarios, lóricos y viajeros del catálogo que no trae, y las
 * reglas del Djinn de sus pares.
 */
export function resolverGuion(
  guion: GuionImportado,
  edicion: string | null,
  datos: { delCatalogo: Map<string, PersonajeDto>; catalogo: PersonajeDto[]; djinn: ReglaDjinnDto[] }
): GuionResueltoDto {
  const { delCatalogo } = datos;
  const conOrden = guion.entradas.map((e) =>
    typeof e === 'string' ? deCatalogo(e, delCatalogo.get(e)) : propio(e),
  );
  const noche = (cual: 'primera' | 'otras') =>
    conOrden
      .filter((p) => p.orden[cual] !== null)
      .sort((a, b) => a.orden[cual]! - b.orden[cual]!)
      .map((p) => p.personaje.id);
  const personajes = conOrden.map((p) => p.personaje);
  // Los legendarios y lóricos del catálogo que no trae el guion (por tipo y nombre)
  const enGuion = new Set(personajes.map((p) => p.id));
  const catalogo = datos.catalogo.filter((p) => !enGuion.has(p.id));
  const npcs = catalogo
    .filter((p) => TIPOS_NPC.includes(p.tipo))
    .sort((a, b) => TIPOS_NPC.indexOf(a.tipo) - TIPOS_NPC.indexOf(b.tipo) || a.nombre.localeCompare(b.nombre))
    .map((p) => deCatalogo(p.id, p).personaje);
  // Y los viajeros que no trae (por nombre)
  const viajeros = catalogo
    .filter((p) => p.tipo === 'traveller')
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map((p) => deCatalogo(p.id, p).personaje);
  return {
    nombre: guion.nombre,
    autor: guion.autor,
    edicion,
    personajes,
    primeraNoche: noche('primera'),
    otrasNoches: noche('otras'),
    npcs,
    viajeros,
    bootlegger: guion.bootlegger,
    fondo: guion.fondo,
    // Las del Djinn: las de los pares de personajes que trae el guion
    djinn: datos.djinn,
  };
}

type ConOrden = { personaje: PersonajeDeGuion; orden: { primera: number | null; otras: number | null } };

/** El catálogo guarda los recordatorios separados por comas («Townsfolk,Wrong»). */
export const listaRecordatorios = (texto: string | null): string[] =>
  (texto ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

function deCatalogo(id: string, p: PersonajeDto | undefined): ConOrden {
  if (!p) {
    return {
      personaje: {
        id,
        nombre: id,
        tipo: 'desconocido',
        habilidad: 'No se ha encontrado este personaje.',
        icono: null,
        iconoBueno: null,
        iconoMalvado: null,
        recordatorioPrimeraNoche: null,
        recordatorioOtrasNoches: null,
        recordatorios: [],
        preparacion: false,
        repetible: false,
        conocido: false,
      },
      orden: { primera: null, otras: null },
    };
  }
  return {
    personaje: {
      id: p.id,
      nombre: p.nombre,
      tipo: p.tipo,
      habilidad: p.habilidad,
      icono: p.icono,
      iconoBueno: p.iconoBueno,
      iconoMalvado: p.iconoMalvado,
      recordatorioPrimeraNoche: p.primeraNoche.recordatorio,
      recordatorioOtrasNoches: p.otrasNoches.recordatorio,
      recordatorios: [...listaRecordatorios(p.recordatorios), ...listaRecordatorios(p.recordatoriosGlobales)],
      preparacion: p.preparacion,
      // `especial` va separado por comas, como los recordatorios
      repetible: listaRecordatorios(p.especial).includes(ESPECIAL_REPETIBLE),
      conocido: true,
    },
    orden: { primera: p.primeraNoche.orden, otras: p.otrasNoches.orden },
  };
}

function propio(p: PersonajePropio): ConOrden {
  return {
    personaje: {
      id: p.id,
      nombre: p.nombre,
      tipo: p.tipo,
      habilidad: p.habilidad,
      icono: p.icono,
      iconoBueno: p.iconoBueno,
      iconoMalvado: p.iconoMalvado,
      recordatorioPrimeraNoche: p.primeraNoche.recordatorio,
      recordatorioOtrasNoches: p.otrasNoches.recordatorio,
      recordatorios: p.recordatorios,
      preparacion: p.preparacion,
      repetible: p.repetible,
      conocido: true,
    },
    orden: { primera: p.primeraNoche.orden, otras: p.otrasNoches.orden },
  };
}
