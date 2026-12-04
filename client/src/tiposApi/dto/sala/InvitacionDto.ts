/** Una invitación a conversar, pendiente de que `para` la acepte o la rechace. */
export interface InvitacionDto {
  id: string;
  de: string;
  para: string;
  /**
   * Si es una petición para unirse a la conversación de `para`: su id. La ven
   * y la pueden aceptar todos sus miembros. Sin ella, `de` invita a `para`.
   */
  conversacion?: string;
}
