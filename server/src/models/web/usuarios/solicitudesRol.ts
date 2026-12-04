import type { UserDto } from '../../../dto/web/usuarios/UserDto';
import type { RoleRequestDto } from '../../../dto/web/usuarios/RoleRequestDto';

type RolSolicitable = RoleRequestDto['requestedRole'];

/** No se pide un rol que ya se tiene, ni dos veces a la vez. */
export function problemaAlSolicitar(user: UserDto, rol: RolSolicitable, suyas: RoleRequestDto[]): string | null {
  if (user.roles.includes(rol)) return `Ya posees el rol de ${rol}.`;
  if (suyas.some((r) => r.requestedRole === rol && r.status === 'pending')) {
    return `Ya tienes una solicitud pendiente para ser ${rol}.`;
  }
  return null;
}

export function solicitudNueva(id: string, userId: string, rol: RolSolicitable, ahora: Date): RoleRequestDto {
  return { id, userId, requestedRole: rol, status: 'pending', createdAt: ahora };
}

/** Se resuelve una solicitud pendiente: aprobada o rechazada. */
export function resolver(solicitud: RoleRequestDto, aprobar: boolean): RoleRequestDto {
  if (solicitud.status !== 'pending') throw new Error('Esta solicitud ya ha sido resuelta.');
  return { ...solicitud, status: aprobar ? 'approved' : 'rejected' };
}

/** Los roles de quien la pidió, con el aprobado; null si ya lo tenía (no hay nada que guardar). */
export function rolesTrasAprobar(roles: UserDto['roles'], rol: RolSolicitable): UserDto['roles'] | null {
  return roles.includes(rol) ? null : [...roles, rol];
}

export function mensajeDeResolucion(aprobar: boolean): string {
  return `Solicitud ${aprobar ? 'aprobada' : 'rechazada'} correctamente.`;
}
