/** Una solicitud de rol (editor o narrador), como la guarda RoleRequestRepository. */
export interface RoleRequestDto {
  id: string;
  userId: string;
  /** El de quien la pide (se lee junto a la solicitud). */
  username?: string;
  /** El de quien la pide (se lee junto a la solicitud). */
  realName?: string;
  requestedRole: 'editor' | 'narrador';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
}
