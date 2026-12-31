import type { Permiso } from './permiso';

/** Lo que se puede hacer con quién está en la sala (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_PARTICIPANTES = [
  'sala:cambiarNombre',
  'sala:cambiarAvatar',
  'sala:subirAvatar',
  'sala:sonido',
  'sala:estiloMano',
  'sala:elegirMano',
  'sala:levantarMano',
  'sala:levantarDosManos',
  'sala:sentarse',
  'sala:levantarse',
  'sala:solicitarGrimorio',
  'sala:accesoGrimorio',
  'sala:hacerseNarrador',
  'sala:solicitarNarrador',
  'sala:responderNarrador',
  'sala:dejarDeNarrar',
  'sala:nombrarNarrador',
  'sala:quitarNarrador',
  'sala:levantarJugador',
  'sala:expulsar',
  'sala:asientos',
] as const;
export type UsoParticipantes = (typeof USOS_PARTICIPANTES)[number];

export const cualquiera: Permiso = () => null;

export const soloNarrador =
  (noPuede: string): Permiso =>
  (_juego, yo) =>
    yo.rol === 'narrador' ? null : noPuede;

/** Los jugadores sentados y los narradores: los que tienen mano (si no, `noPuede`). */
export const conMano =
  (noPuede: string): Permiso =>
  (_juego, yo) =>
    yo.rol === 'jugador' || yo.rol === 'narrador' ? null : noPuede;

/** Quién puede hacer cada cosa y, si no, por qué. */
export const PERMISOS: Record<UsoParticipantes, Permiso> = {
  'sala:cambiarNombre': cualquiera,
  'sala:cambiarAvatar': cualquiera,
  'sala:subirAvatar': cualquiera,
  'sala:sonido': cualquiera,
  'sala:estiloMano': cualquiera,
  'sala:elegirMano': conMano('Solo los jugadores sentados y los narradores tienen mano que levantar.'),
  'sala:levantarMano': conMano('Solo los jugadores sentados y los narradores pueden levantar la mano.'),
  // Solo la Banshee muerta con «Has Ability»
  'sala:levantarDosManos': ({ partida }, yo) =>
    yo.rol === 'jugador' && partida.manos.votaDoble(yo.id) ? null : 'Solo la Banshee con su habilidad puede levantar las dos manos.',
  // Quien ve el grimorio del narrador no puede jugar: sabría los personajes de todos
  'sala:sentarse': ({ partida }, yo) => {
    if (yo.rol === 'jugador') return 'Ya estás sentado.';
    if (yo.rol === 'narrador') return 'Los narradores no se sientan en la plaza.';
    return partida.acceso.de(yo.id) !== 'concedido' ? null : 'Quien ha visto el grimorio del narrador no puede sentarse en la plaza.';
  },
  'sala:levantarse': (_juego, yo) => (yo.rol === 'jugador' ? null : 'No estás sentado.'),
  // Con narrador virtual, lo concede él al momento
  'sala:solicitarGrimorio': ({ sala, partida }, yo) => {
    if (yo.rol !== 'visitante') return 'Solo los visitantes piden ver el grimorio.';
    const acceso = partida.acceso.de(yo.id);
    if (acceso === 'concedido') return 'Ya ves el grimorio.';
    if (acceso === 'solicitado') return 'Ya lo has pedido.';
    return sala.participantes.papeles.hayNarrador() ? null : 'La sala no tiene narrador.';
  },
  'sala:accesoGrimorio': soloNarrador('Solo un narrador decide quién ve el grimorio.'),
  'sala:hacerseNarrador': ({ sala }) => (sala.participantes.papeles.hayNarrador() ? 'La sala ya tiene narrador.' : null),
  // Solo con un narrador que pueda responder (el virtual no responde)
  'sala:solicitarNarrador': ({ sala }, yo) => {
    if (yo.rol === 'narrador') return 'Ya eres narrador.';
    if (sala.participantes.solicitudes.pide(yo.id)) return 'Ya lo has pedido.';
    const responde = sala.participantes.papeles.narradores().some((p) => p.persona.tipo !== 'virtual');
    return responde ? null : 'No hay ningún narrador que pueda responder.';
  },
  'sala:responderNarrador': soloNarrador('Solo un narrador decide quién más narra.'),
  'sala:dejarDeNarrar': soloNarrador('No eres narrador.'),
  'sala:nombrarNarrador': soloNarrador('Solo un narrador puede nombrar a otro.'),
  // Solo si hay a quién: otro narrador además de uno mismo
  'sala:quitarNarrador': ({ sala }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede quitar a otro.';
    return sala.participantes.participantes().some((p) => p.rol === 'narrador' && p.id !== yo.id) ? null : 'No hay otro narrador.';
  },
  // Solo si hay alguien sentado
  'sala:levantarJugador': ({ sala }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede levantar a un jugador.';
    return sala.participantes.participantes().some((p) => p.rol === 'jugador') ? null : 'No hay nadie sentado.';
  },
  // Solo si hay alguien que no narra
  'sala:expulsar': ({ sala }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede expulsar a alguien.';
    return sala.participantes.participantes().some((p) => p.rol !== 'narrador') ? null : 'No hay nadie a quien expulsar.';
  },
  'sala:asientos': soloNarrador('Solo un narrador puede cambiar los asientos.'),
};
