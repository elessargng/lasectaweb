import { NPC_FERRYMAN, NPC_GARDENER } from '../../partida/personajesEspeciales';
import type { Permiso } from './permiso';

/** Lo que se puede hacer con el grimorio (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_GRIMORIO = [
  'grimorio:personaje',
  'grimorio:intercambiar',
  'grimorio:alineamiento',
  'grimorio:vida',
  'grimorio:confirmarMuerte',
  'grimorio:voto',
  'grimorio:barquero',
  'grimorio:recordatorio',
  'grimorio:recordatorioTexto',
  'grimorio:quitarRecordatorio',
  'grimorio:nota',
  'grimorio:borrarNota',
  'grimorio:enviar',
] as const;
export type UsoGrimorio = (typeof USOS_GRIMORIO)[number];

/** Un narrador, con asientos en la plaza (si no es narrador, `noPuede`). */
export const conAsientos =
  (noPuede: string): Permiso =>
  ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return noPuede;
    return partida.plaza().length > 0 ? null : 'La plaza no tiene asientos.';
  };

export const soloNarrador =
  (noPuede: string): Permiso =>
  (_juego, yo) =>
    yo.rol === 'narrador' ? null : noPuede;

/** Quién puede hacer cada cosa con el grimorio y, si no, por qué. */
export const PERMISOS: Record<UsoGrimorio, Permiso> = {
  'grimorio:personaje': conAsientos('Solo un narrador puede cambiar las fichas.'),
  // Con el Gardener, mientras los personajes repartidos no se hayan entregado
  'grimorio:intercambiar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede intercambiar las fichas.';
    if (!partida.npcs.activo(NPC_GARDENER)) return 'Las fichas solo se intercambian con el Gardener en juego.';
    if (!partida.entregas.fichasRetenidas()) return 'Los personajes ya se han entregado: ya no se intercambian.';
    return partida.plaza().length > 1 ? null : 'Hacen falta dos asientos.';
  },
  'grimorio:alineamiento': conAsientos('Solo un narrador puede cambiar las fichas.'),
  'grimorio:vida': conAsientos('Solo un narrador puede matar o revivir.'),
  'grimorio:confirmarMuerte': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede anunciar una muerte.';
    return partida.plaza().some((a) => a.muertePendiente) ? null : 'No hay ninguna muerte por anunciar.';
  },
  'grimorio:voto': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador quita o devuelve votos.';
    return partida.plaza().some((a) => a.muerto) ? null : 'No hay ningún muerto.';
  },
  'grimorio:barquero': ({ partida }, yo) =>
    yo.rol === 'narrador' && partida.npcs.activo(NPC_FERRYMAN) ? null : 'Solo un narrador, con el Barquero en juego, devuelve los votos a los muertos.',
  'grimorio:recordatorio': conAsientos('Solo un narrador pone recordatorios.'),
  'grimorio:recordatorioTexto': conAsientos('Solo un narrador pone recordatorios.'),
  'grimorio:quitarRecordatorio': soloNarrador('Solo un narrador quita recordatorios.'),
  'grimorio:nota': conAsientos('Solo un narrador escribe notas.'),
  'grimorio:borrarNota': soloNarrador('Solo un narrador borra notas.'),
  'grimorio:enviar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador envía el grimorio.';
    return partida.plaza().some((a) => a.participanteId) ? null : 'No hay nadie sentado.';
  },
};
