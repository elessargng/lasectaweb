import type { SalaDeJuego } from '../SalaDeJuego';
import type { Conversacion } from '../conversaciones';

/** Lo que puede emitir alguien en una sala de vídeo. */
export interface PermisosVideo {
  /** Puede emitir (micrófono y, si `camara`, cámara). Si no, solo ve y oye. */
  publicar: boolean;
  camara: boolean;
  /** Puede emitir el micrófono (por defecto, sí): no, si el narrador ha pedido silencio. */
  microfono?: boolean;
}

/**
 * Si alguien tiene que callar: un jugador, con el silencio pedido o si la palabra
 * la tiene otro (al nominar con el narrador virtual). Los narradores siguen hablando.
 */
function callado({ sala, partida }: SalaDeJuego, id: string): boolean {
  const palabra = partida.nominaciones.palabra();
  return (partida.npcs.silencio() || (palabra !== null && palabra !== id)) && sala.participantes.buscar(id)?.rol === 'jugador';
}

/**
 * Los permisos en la mesa de alguien, según su papel, la fase, si conversa en
 * privado (`conversacion`, la suya si la tiene) y el silencio. En la mesa todos ven
 * y oyen; emiten los jugadores y los narradores, y de noche nadie emite cámara.
 */
export function permisosEnMesa(juego: SalaDeJuego, id: string, conversacion: Conversacion | undefined): PermisosVideo {
  const { sala, partida } = juego;
  const p = sala.participantes.buscar(id);
  const puede = !!p && (p.rol === 'jugador' || p.rol === 'narrador');
  const dia = partida.fases.actual().momento !== 'noche';
  // Quien está en una conversación (hablando o escuchando) no emite en la mesa; si
  // el narrador no oculta sus cámaras, los que hablan en ella siguen emitiendo la cámara
  if (!conversacion) return { publicar: puede, camara: dia, microfono: !callado(juego, id) };
  const camara = puede && dia && !partida.configuracion.actual().ocultarCamarasConversacion && conversacion.miembros.includes(id);
  return { publicar: camara, camara, microfono: false };
}

/** Los permisos en una conversación: los miembros hablan y se ven (salvo el silencio); los oyentes, no. */
export function permisosEnConversacion(juego: SalaDeJuego, id: string, habla: boolean): PermisosVideo {
  return { publicar: habla, camara: habla, microfono: habla && !callado(juego, id) };
}
