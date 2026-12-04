import type { Participante } from '../Participantes';
import type { SalaDeJuego } from '../../SalaDeJuego';

/**
 * Si alguien puede hacer algo ahora: null o, si no, por qué. Cada parte de la sala
 * (bolsa, reloj, día…) tiene en esta carpeta su lista de usos y su tabla de
 * permisos; su servicio la aplica (services/botc/sala/UsosSala).
 */
export type Permiso = (juego: SalaDeJuego, yo: Participante) => string | null;
