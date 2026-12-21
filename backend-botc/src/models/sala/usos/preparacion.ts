import { NPC_BOOTLEGGER, NPC_SILENCIO, NPC_STORMCATCHER } from '../../partida/personajesEspeciales';
import type { Permiso } from './permiso';

/** Lo que se puede hacer al preparar la partida (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_PREPARACION = [
  'preparacion:configurar',
  'preparacion:privados',
  'preparacion:guion',
  'preparacion:fondo',
  'preparacion:skin',
  'preparacion:npc',
  'preparacion:bootlegger',
  'preparacion:stormcatcher',
  'preparacion:silencio',
  'preparacion:asignarPersonajes',
  'preparacion:entregarFichas',
] as const;
export type UsoPreparacion = (typeof USOS_PREPARACION)[number];

/** El fondo de la sala que se pide: el de por defecto, una imagen subida (data URL) o una imagen o un vídeo público de la Biblioteca. */
export type PeticionFondo = { predeterminado: true } | { imagen: unknown } | { biblioteca: string };

/** Solo un narrador (si no, `noPuede`). */
export const soloNarrador =
  (noPuede: string): Permiso =>
  (_juego, yo) =>
    yo.rol === 'narrador' ? null : noPuede;

/** Un narrador, con un guion elegido (si no es narrador, `noPuede`). */
export const conGuion =
  (noPuede: string): Permiso =>
  ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return noPuede;
    return partida.guion.actual() ? null : 'Antes hay que elegir un guion.';
  };

/** Quién puede hacer cada cosa al preparar la partida y, si no, por qué. */
export const PERMISOS: Record<UsoPreparacion, Permiso> = {
  'preparacion:configurar': soloNarrador('Solo un narrador puede cambiar los ajustes de la partida.'),
  'preparacion:privados': soloNarrador('Solo un narrador abre o cierra los privados.'),
  'preparacion:guion': soloNarrador('Solo un narrador puede cambiar el guion.'),
  'preparacion:fondo': soloNarrador('Solo un narrador puede cambiar el fondo de la sala.'),
  'preparacion:skin': soloNarrador('Solo un narrador puede cambiar la skin de la sala.'),
  'preparacion:npc': conGuion('Solo un narrador pone NPCs en juego.'),
  'preparacion:bootlegger': ({ partida }, yo) =>
    yo.rol === 'narrador' && partida.npcs.activo(NPC_BOOTLEGGER) ? null : 'Solo un narrador, con el Bootlegger en juego, escribe sus reglas.',
  'preparacion:stormcatcher': ({ partida }, yo) =>
    yo.rol === 'narrador' && partida.npcs.activo(NPC_STORMCATCHER) ? null : 'Solo un narrador, con el Storm Catcher en juego, nombra su personaje.',
  // Solo con el Bibliotecario del Infierno en juego
  'preparacion:silencio': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador pide silencio.';
    return partida.npcs.npcs().includes(NPC_SILENCIO) ? null : 'Solo se pide silencio con el Bibliotecario del Infierno en juego.';
  },
  // Solo en la preparación
  'preparacion:asignarPersonajes': (juego, yo) => {
    const noPuede = conGuion('Solo un narrador puede repartir los personajes.')(juego, yo);
    if (noPuede) return noPuede;
    return juego.partida.fases.actual().momento === 'preparacion' ? null : 'Los personajes solo se asignan en la preparación.';
  },
  'preparacion:entregarFichas': ({ partida }, yo) =>
    yo.rol === 'narrador' && partida.entregas.fichasRetenidas() ? null : 'No hay personajes por entregar.',
};
