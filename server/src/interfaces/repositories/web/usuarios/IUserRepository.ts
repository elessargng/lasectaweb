import type { UserDto } from '../../../../dto/web/usuarios/UserDto';
import type { RestablecerClaveDto } from '../../../../dto/web/usuarios/RestablecerClaveDto';

/** Las cuentas de la web y sus roles. */
export interface IUserRepository {
  findByUsername(username: string): Promise<UserDto | undefined>;
  findById(id: string): Promise<UserDto | undefined>;
  /** Las cuentas con esos ids (las que existan). */
  findByIds(ids: readonly string[]): Promise<UserDto[]>;
  findByConfirmationToken(token: string): Promise<UserDto | undefined>;
  /** Todas las cuentas con ese correo (puede haber varias). */
  findAllByEmail(email: string): Promise<UserDto[]>;
  findByPasswordResetTokenHash(tokenHash: string): Promise<UserDto | undefined>;
  /** Guarda el enlace para restablecer la contraseña. */
  setPasswordReset(enlace: RestablecerClaveDto): Promise<void>;
  /** Cambia la contraseña, gasta el enlace de recuperación y deja la cuenta confirmada. */
  resetPassword(userId: string, passwordHash: string): Promise<void>;
  /** Borra las cuentas sin confirmar cuyo enlace ya caducó: cuántas. */
  deleteExpiredUnconfirmed(now: Date): Promise<number>;
  listAll(): Promise<UserDto[]>;
  save(user: UserDto): Promise<UserDto>;
  update(user: UserDto): Promise<UserDto>;
}
