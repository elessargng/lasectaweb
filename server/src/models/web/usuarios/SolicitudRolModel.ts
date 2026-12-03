import type { IRoleRequestRepository } from '../../../interfaces/repositories/web/usuarios/IRoleRequestRepository';
import type { RoleRequestDto } from '../../../dto/web/usuarios/RoleRequestDto';

/** Las solicitudes para ser editor o narrador. */
export class SolicitudRolModel {
  constructor(private readonly solicitudes: IRoleRequestRepository) {}

  buscar(id: string): Promise<RoleRequestDto | undefined> {
    return this.solicitudes.findById(id);
  }

  pendientes(): Promise<RoleRequestDto[]> {
    return this.solicitudes.listPending();
  }

  deUsuario(userId: string): Promise<RoleRequestDto[]> {
    return this.solicitudes.listAllForUser(userId);
  }

  crear(solicitud: RoleRequestDto): Promise<RoleRequestDto> {
    return this.solicitudes.save(solicitud);
  }

  actualizar(solicitud: RoleRequestDto): Promise<RoleRequestDto> {
    return this.solicitudes.update(solicitud);
  }
}
