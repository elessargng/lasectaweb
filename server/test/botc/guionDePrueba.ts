import type { GuionResuelto } from '../../src/models/botc/catalogo/GuionResuelto';
import type { PersonajeDeGuion } from '../../src/models/botc/catalogo/PersonajeDeGuion';
import type { TipoPersonaje } from '../../src/models/botc/catalogo/TipoPersonaje';
import { Bolsa, type PoderDe } from '../../src/models/botc/partida/Bolsa';
import { PODERES_BOLSA } from '../../src/models/botc/personajes';
import type { SalaLlegadaDto } from '../../src/dto/botc/sala/SalaLlegadaDto';

/** Un personaje del guion con lo mínimo: su id, su tipo y sus recordatorios. */
export const personaje = (id: string, tipo: TipoPersonaje, recordatorios: string[] = []): PersonajeDeGuion => ({
  id,
  nombre: id,
  tipo,
  habilidad: '',
  icono: null,
  iconoBueno: null,
  iconoMalvado: null,
  recordatorioPrimeraNoche: null,
  recordatorioOtrasNoches: null,
  recordatorios,
  preparacion: false,
  repetible: false,
  conocido: true,
});

/**
 * Un guion pequeño con los personajes que usan los tests: aldeanos, un
 * forastero, esbirros y un demonio; los viajeros y NPCs, del catálogo (no del guion).
 */
export const guionDePrueba = (): GuionResuelto => ({
  nombre: 'Guion de prueba',
  autor: null,
  edicion: null,
  personajes: [
    personaje('washerwoman', 'townsfolk'),
    personaje('librarian', 'townsfolk'),
    personaje('investigator', 'townsfolk'),
    personaje('chef', 'townsfolk'),
    personaje('empath', 'townsfolk'),
    personaje('undertaker', 'townsfolk', ['Die Today']),
    personaje('matron', 'townsfolk'),
    personaje('virgin', 'townsfolk', ['No Ability']),
    personaje('drunk', 'outsider', ['Is The Drunk']),
    personaje('fool', 'townsfolk', ['No Ability']),
    personaje('sailor', 'townsfolk', ['Drunk']),
    personaje('poisoner', 'minion', ['Poisoned']),
    personaje('spy', 'minion'),
    personaje('organgrinder', 'minion', ['About To Die', 'Drunk']),
    personaje('imp', 'demon', ['Dead']),
    personaje('banshee', 'townsfolk', ['Has Ability']),
    personaje('cannibal', 'townsfolk', ['Poisoned', 'Lunch']),
    personaje('leviathan', 'demon', ['1', '2', '3', '4', '5', 'Good Player Executed']),
    personaje('lilmonsta', 'demon', ['Is The Demon']),
  ],
  primeraNoche: [],
  otrasNoches: [],
  npcs: [personaje('gardener', 'fabled'), personaje('tor', 'loric'), personaje('hellslibrarian', 'loric'), personaje('revolutionary', 'fabled', ['Used']), personaje('pope', 'fabled')],
  viajeros: [personaje('voudon', 'traveller'), personaje('butcher', 'traveller'), personaje('apprentice', 'traveller', ['Is The Apprentice'])],
  bootlegger: [],
  fondo: null,
  djinn: [],
});

/** Los 7 de la bolsa de una partida de 7: 5 aldeanos, 1 esbirro y 1 demonio. */
export const BOLSA_DE_SIETE = ['washerwoman', 'librarian', 'investigator', 'chef', 'empath', 'poisoner', 'imp'];

export const invitado = (nombre: string): SalaLlegadaDto => ({
  cuenta: null,
  nombreBase: nombre,
  alias: '',
  avatarPorDefecto: '/logo-2.png',
  avatarElegido: null,
});

export const conCuenta = (userId: string, nombre: string, partidasJugadas: number | null = 20): SalaLlegadaDto => ({
  cuenta: { usuarioId: userId, partidasJugadas },
  nombreBase: nombre,
  alias: '',
  avatarPorDefecto: null,
  avatarElegido: null,
});

/** Trouble Brewing, con lo que usan los tests del despertar guiado (los personajes con sus recordatorios). */
export const guionTroubleBrewing = (): GuionResuelto => ({
  ...guionDePrueba(),
  nombre: 'Trouble Brewing',
  edicion: 'troublebrewing',
  personajes: [
    personaje('washerwoman', 'townsfolk', ['Townsfolk', 'Wrong']),
    personaje('librarian', 'townsfolk', ['Outsider', 'Wrong']),
    personaje('investigator', 'townsfolk', ['Minion', 'Wrong']),
    personaje('chef', 'townsfolk'),
    personaje('empath', 'townsfolk'),
    personaje('fortuneteller', 'townsfolk', ['Red Herring']),
    personaje('undertaker', 'townsfolk', ['Die Today']),
    personaje('monk', 'townsfolk', ['Safe']),
    personaje('ravenkeeper', 'townsfolk'),
    personaje('soldier', 'townsfolk'),
    personaje('mayor', 'townsfolk'),
    personaje('virgin', 'townsfolk', ['No Ability']),
    personaje('slayer', 'townsfolk', ['No Ability']),
    personaje('butler', 'outsider', ['Master']),
    personaje('drunk', 'outsider', ['Is The Drunk']),
    personaje('recluse', 'outsider'),
    personaje('saint', 'outsider'),
    personaje('poisoner', 'minion', ['Poisoned']),
    personaje('spy', 'minion'),
    personaje('scarletwoman', 'minion', ['Is The Demon']),
    personaje('imp', 'demon', ['Dead']),
  ],
});

/** No Greater Joy (para 5 o 6 jugadores), con lo que usan los tests. */
export const guionNoGreaterJoy = (): GuionResuelto => ({
  ...guionDePrueba(),
  nombre: 'No Greater Joy',
  edicion: 'nogreaterjoy',
  personajes: [
    personaje('investigator', 'townsfolk', ['Minion', 'Wrong']),
    personaje('clockmaker', 'townsfolk'),
    personaje('empath', 'townsfolk'),
    personaje('chambermaid', 'townsfolk'),
    personaje('artist', 'townsfolk', ['No Ability']),
    personaje('sage', 'townsfolk'),
    personaje('drunk', 'outsider', ['Is The Drunk']),
    personaje('klutz', 'outsider'),
    personaje('scarletwoman', 'minion', ['Is The Demon']),
    personaje('baron', 'minion'),
    personaje('imp', 'demon', ['Dead']),
  ],
  primeraNoche: ['investigator', 'clockmaker', 'empath', 'chambermaid'],
  otrasNoches: ['scarletwoman', 'imp', 'empath', 'sage', 'chambermaid'],
});

/** Un azar con semilla (mulberry32): las mismas elecciones cada vez. */
export function conSemilla(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Una bolsa sin partida, solo por sus reglas (con los poderes de verdad de cada personaje). */
export const bolsaDePrueba = (poderDe: PoderDe = (id) => PODERES_BOLSA.get(id)): Bolsa =>
  new Bolsa({
    plaza: () => [],
    esViajero: () => false,
    personaje: () => undefined,
    personajes: () => [],
    npcs: () => [],
    poderDe,
    popeEnJuego: () => false,
    reglas: (_jugadores, personajes) => personajes,
    darPersonaje: () => {},
    azar: conSemilla(1),
  });
