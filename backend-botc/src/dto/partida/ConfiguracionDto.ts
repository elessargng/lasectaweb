import type { MensajesPrivados } from '../../models/canalesChat';

/** Ajustes de la partida que fija el narrador y valen para todos. */
export interface ConfiguracionDto {
  /** Cada jugador puede cambiar las fichas en su propio grimorio (si no, solo las ve). */
  grimorioJugadores: boolean;
  /** Lo que tarda la aguja en pasar de una ficha a la siguiente al votar, en segundos. */
  segundosPorFicha: number;
  /** Mensajes privados entre jugadores: ninguno, solo con los vecinos o con todos. */
  mensajes: MensajesPrivados;
  /**
   * El fondo de la sala: una imagen en /uploads/sala/fondos (subida o de la
   * Biblioteca), la dirección https del fondo que trae el guion, o null: el de por defecto.
   */
  fondo: string | null;
  /**
   * Las cámaras de quien conversa en privado no se ven en la plaza (de entrada,
   * sí se ocultan). Si no, en la plaza se ve su cámara, sin su voz (de día: de
   * noche no hay cámaras en la plaza).
   */
  ocultarCamarasConversacion: boolean;
  /** La skin que ha puesto el narrador (su id: la definición, en GET /api/skins/:id), o null: ninguna. */
  skin: number | null;
}
