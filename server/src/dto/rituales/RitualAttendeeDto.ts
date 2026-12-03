/** Una persona apuntada a una partida de La Secta. */
export interface RitualAttendeeDto {
  /** Repetición de la serie a la que se apuntó; vacío en una partida suelta. */
  occurrence: string;
  userId: string;
  username: string;
  profilePicture?: string;
  signedUpAt: string;
}
