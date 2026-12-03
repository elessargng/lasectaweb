import type { RoleRequestDto } from '../../../../dto/web/usuarios/RoleRequestDto';

/** Las solicitudes de rol (editor o narrador). */
export interface IRoleRequestRepository {
  save(req: RoleRequestDto): Promise<RoleRequestDto>;
  findById(id: string): Promise<RoleRequestDto | undefined>;
  /** Las pendientes, con el nombre de quien las pide. */
  listPending(): Promise<RoleRequestDto[]>;
  listAllForUser(userId: string): Promise<RoleRequestDto[]>;
  update(req: RoleRequestDto): Promise<RoleRequestDto>;
}
