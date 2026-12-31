import type { IdiomaDto } from '../../dto/catalogo/IdiomaDto';
import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import type { ReglaDjinnDto } from '../../dto/catalogo/ReglaDjinnDto';
import type { TraduccionPersonajeDto } from '../../dto/catalogo/TraduccionPersonajeDto';

/**
 * Las dos versiones de los personajes que ofrece La Secta: una en español y otra en
 * inglés. Cada una es una traducción de base con unos pocos nombres cambiados (los
 * inventados del juego: «Fang Gu», «Al-Hadikhia»…), allí donde salgan: en el nombre
 * del personaje y en las habilidades y los recordatorios que lo citan.
 */
export interface VersionLaSecta {
  idioma: IdiomaDto;
  /**
   * El paquete de la fuente del que sale, que también se guarda tal cual (no se ofrece
   * en las listas: es la base de las traducciones que cada uno sube en su navegador);
   * null si sale del catálogo (el original, en inglés).
   */
  paquete: IdiomaDto | null;
  /** Los nombres que cambian: el de la base y el de La Secta. */
  nombres: Record<string, string>;
}

/** Los que se llaman igual en la base en español y en el original, y también en las dos versiones. */
const NOMBRES_COMUNES: Record<string, string> = {
  'Al-Hadikhia': 'Aljarero',
  'Fang Gu': 'Frank Furt',
  Kazali: 'Zagal',
  Lleech: 'Leech',
  'No Dashii': 'Afeira',
  Po: 'Capo',
  Pukka: 'Ruka',
  Shabaloth: 'Domingoth',
  Vigormortis: 'Vigoroso',
  Vortox: 'Virtuoxo',
  Yaggababble: 'Blablador',
  Zombuul: 'Zombie',
  Cerenovus: 'Comecocos',
  Mezepheles: 'Chaqueteador',
  'Pit-Hag': 'Quin-quij',
  Xaan: 'Tatachan',
  Alsaahir: 'Arsaquillo',
  Shugenja: 'Elsuyo',
  Voudon: 'Vudú',
  'Deus Ex Fiasco': 'La cagué',
  Fibbin: 'Engañador',
  Tor: 'Thor',
};

const NOMBRES_ES: Record<string, string> = {
  ...NOMBRES_COMUNES,
  Riot: 'Rito',
  'Pequeño Monstruo': 'Monstruito',
  'Señor de Typhon': 'Torito',
  Explosivo: 'Bombero',
  'Dios de Ug': 'Señor de la guerra',
  Zenomante: 'Bromista',
};

const NOMBRES_EN: Record<string, string> = {
  ...NOMBRES_COMUNES,
  Riot: 'Rite',
  "Lil' Monsta": 'Monster',
  'Lord of Typhon': 'Bull',
  Boomdandy: 'Bomberman',
  Cacklejack: 'Changer',
  'God of Ug': 'God of War',
  Zenomancer: 'Joker',
};

export const ESPANOL_LA_SECTA: VersionLaSecta = {
  idioma: { id: 'lasecta-es', nombre: 'Español (La Secta)', codigo: 'es', tieneGeneros: false },
  paquete: { id: 'bumble3ee', nombre: 'Bumblebee', codigo: 'es', tieneGeneros: false },
  nombres: NOMBRES_ES,
};

export const INGLES_LA_SECTA: VersionLaSecta = {
  idioma: { id: 'lasecta-en', nombre: 'English (La Secta)', codigo: 'en', tieneGeneros: false },
  paquete: null,
  nombres: NOMBRES_EN,
};

/** Las dos, en el orden en que se ofrecen. */
export const VERSIONES_LA_SECTA: readonly VersionLaSecta[] = [ESPANOL_LA_SECTA, INGLES_LA_SECTA];

/** Los idiomas que tiene que haber guardados: las versiones y los paquetes de los que salen. */
export const IDIOMAS_GUARDADOS: readonly string[] = VERSIONES_LA_SECTA.flatMap((v) => (v.paquete ? [v.paquete.id, v.idioma.id] : [v.idioma.id]));

/** Un nombre tal cual en una expresión regular; el apóstrofo, recto o tipográfico. */
const literal = (nombre: string) => nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]");

/** Los nombres como palabras enteras («Po» no es «Poisoner»), los largos antes («Lord of Typhon» antes que «Tor»). */
function buscador(nombres: Record<string, string>): RegExp {
  const alternativas = Object.keys(nombres).sort((a, b) => b.length - a.length).map(literal);
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternativas.join('|')})(?![\\p{L}\\p{N}])`, 'gu');
}

/** Cambia en un texto los nombres de la base por los de La Secta. */
export function sustituidor(nombres: Record<string, string>): (texto: string) => string {
  const patron = buscador(nombres);
  return (texto) => texto.replace(patron, (hallado) => nombres[hallado.replace(/’/g, "'")] ?? hallado);
}

/** Los textos de una traducción: en todos puede salir un nombre. */
const TEXTOS = ['nombre', 'habilidad', 'recordatorios', 'recordatoriosGlobales', 'recordatorioPrimeraNoche', 'recordatorioOtrasNoches'] as const;

/** Las traducciones de la base con los nombres de esa versión, en todos sus textos. */
export function conNombresDeLaSecta(base: TraduccionPersonajeDto[], version: VersionLaSecta): TraduccionPersonajeDto[] {
  const cambiar = sustituidor(version.nombres);
  return base.map((t) => {
    const copia = { ...t };
    for (const campo of TEXTOS) copia[campo] = t[campo] === null ? null : cambiar(t[campo]);
    return copia;
  });
}

/** Un personaje del catálogo como «traducción» al original: la base de la versión en inglés. */
export function traduccionDelOriginal(p: PersonajeDto): TraduccionPersonajeDto {
  const { nombre, habilidad, recordatorios, recordatoriosGlobales } = p;
  const noches = { recordatorioPrimeraNoche: p.primeraNoche.recordatorio, recordatorioOtrasNoches: p.otrasNoches.recordatorio };
  return { personajeId: p.id, nombre, habilidad, recordatorios, recordatoriosGlobales, ...noches };
}

const enInglesDeLaSecta = sustituidor(NOMBRES_EN);

/** Las reglas del Djinn solo existen en inglés: con los nombres de la versión en inglés. */
export const reglaConNombresDeLaSecta = (regla: ReglaDjinnDto): ReglaDjinnDto => ({ ...regla, texto: enInglesDeLaSecta(regla.texto) });
