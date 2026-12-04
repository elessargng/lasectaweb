/** Quién se conecta, según el token o el nombre de invitado. */
export interface SalaLlegadaDto {
  /** Con la que entra (null: invitado), con las partidas que ha jugado (null si no se sabe). */
  cuenta: { usuarioId: string; partidasJugadas: number | null } | null;
  /** Su nombre de usuario, o el nombre con el que entra el invitado. */
  nombreBase: string;
  /** Nombre que prefiere mostrar en la sala (vacío: el base). */
  alias: string;
  /** El que lleva si no elige otro: el de su cuenta en la web (null si no tiene) o, si es invitado, el logo. */
  avatarPorDefecto: string | null;
  /** El que eligió para la sala (ver `SALA_AVATARES`); null: el por defecto. */
  avatarElegido: string | null;
}
