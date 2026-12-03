import { DjinnRepository } from '../../../repositories/sqlite/botc/catalogo/DjinnRepository';
import { PersonajeRepository } from '../../../repositories/sqlite/botc/catalogo/PersonajeRepository';
import type { IDjinnRepository } from '../../../interfaces/repositories/botc/catalogo/IDjinnRepository';
import type { IPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { PersonajeDto } from '../../../dto/botc/catalogo/PersonajeDto';
import { PersonajeModel } from '../../../models/botc/catalogo/PersonajeModel';
import { ReglaDjinnModel } from '../../../models/botc/catalogo/ReglaDjinnModel';
import { GuionImportado } from '../../../models/botc/catalogo/GuionImportado';
import { GuionPredeterminado } from '../../../models/botc/catalogo/GuionPredeterminado';
import { GuionResuelto } from '../../../models/botc/catalogo/GuionResuelto';
import { ESPECIAL_REPETIBLE } from '../../../models/botc/catalogo/Personaje';
import { PersonajeDeGuion } from '../../../models/botc/catalogo/PersonajeDeGuion';
import { PersonajePropio } from '../../../models/botc/catalogo/PersonajePropio';
import { TIPOS_NPC } from '../../../models/botc/catalogo/TipoPersonaje';
import { GuionInvalidoError } from '../../../models/botc/catalogo/GuionInvalidoError';
import { leerGuionJson } from '../../../models/botc/catalogo/lectorGuionJson';

/**
 * Los guiones por defecto: las tres ediciones base, con sus aldeanos, forasteros,
 * esbirros y demonios, y los que son una lista fija de personajes de varias
 * ediciones (`personajes`, como No Greater Joy, para 5 o 6 jugadores).
 */
const PREDETERMINADOS: (GuionPredeterminado & { personajes?: readonly string[] })[] = [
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
const TIPOS_BASE = ['townsfolk', 'outsider', 'minion', 'demon'] as const;

/**
 * Todo lo de los guiones: el catálogo de personajes, los guiones por defecto,
 * importar un guion (JSON) y resolverlo a sus personajes y su orden de noche.
 * Lee el catálogo y las reglas del Djinn de la copia local, nunca de fuera.
 */
export class GuionService {
  private readonly personajes: PersonajeModel;
  private readonly djinn: ReglaDjinnModel;

  constructor(
    personajes: IPersonajeRepository = new PersonajeRepository(),
    djinn: IDjinnRepository = new DjinnRepository(),
  ) {
    this.personajes = new PersonajeModel(personajes);
    this.djinn = new ReglaDjinnModel(djinn);
  }

  catalogo(): Promise<PersonajeDto[]> {
    return this.personajes.catalogo();
  }

  predeterminados(): GuionPredeterminado[] {
    return PREDETERMINADOS.map(({ id, nombre, autor }) => ({ id, nombre, autor }));
  }

  /** Uno de los guiones por defecto, ya resuelto. */
  async guionPredeterminado(id: string): Promise<GuionResuelto> {
    const guion = PREDETERMINADOS.find((g) => g.id === id);
    if (!guion) throw new GuionInvalidoError('Ese guion no existe.');
    const entradas = guion.personajes
      ? (await this.personajes.porIds([...guion.personajes])).map((p) => p.id)
      : (await this.personajes.deEdicion(guion.id, TIPOS_BASE)).map((p) => p.id);
    if (entradas.length === 0) throw new GuionInvalidoError('Todavía no se han cargado los personajes. Prueba en un rato.');
    // Los de lista fija, en su orden
    if (guion.personajes) entradas.sort((a, b) => guion.personajes!.indexOf(a) - guion.personajes!.indexOf(b));
    return this.resolver({ nombre: guion.nombre, autor: guion.autor, entradas, bootlegger: [], fondo: null }, guion.id);
  }

  /** Un guion importado de un JSON (formato del editor de guiones de BotC), ya resuelto. */
  async importar(contenido: unknown, nombreArchivo?: string): Promise<GuionResuelto> {
    const nombre = typeof nombreArchivo === 'string' ? nombreArchivo.replace(/\.json$/i, '') : undefined;
    return this.resolver(leerGuionJson(contenido, nombre));
  }

  /** Los personajes del guion con sus datos (catálogo o propios) y el orden de cada noche. */
  private async resolver(guion: GuionImportado, edicion: string | null = null): Promise<GuionResuelto> {
    const ids = guion.entradas.filter((e): e is string => typeof e === 'string');
    const delCatalogo = new Map((await this.personajes.porIds(ids)).map((p) => [p.id, p]));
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
    const catalogo = (await this.personajes.catalogo()).filter((p) => !enGuion.has(p.id));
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
      djinn: await this.djinn.entre([...enGuion]),
    };
  }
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
