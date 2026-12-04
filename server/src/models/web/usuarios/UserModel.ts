import crypto from 'crypto';
import type { IUserRepository } from '../../../interfaces/repositories/web/usuarios/IUserRepository';
import type { UserDto } from '../../../dto/web/usuarios/UserDto';

/** El token del enlace para restablecer la contraseña no se guarda: se guarda su hash. */
export const hashTokenRestablecer = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

/** Las cuentas de la web. */
export class UserModel {
  constructor(private readonly usuarios: IUserRepository) {}

  buscar(id: string): Promise<UserDto | undefined> {
    return this.usuarios.findById(id);
  }

  /** Las cuentas con esos ids (las que existan). */
  varias(ids: readonly string[]): Promise<UserDto[]> {
    return this.usuarios.findByIds(ids);
  }

  porNombre(username: string): Promise<UserDto | undefined> {
    return this.usuarios.findByUsername(username);
  }

  porCorreo(email: string): Promise<UserDto[]> {
    return this.usuarios.findAllByEmail(email);
  }

  porTokenConfirmacion(token: string): Promise<UserDto | undefined> {
    return this.usuarios.findByConfirmationToken(token);
  }

  /** La cuenta de ese enlace para restablecer la contraseña (el token tal como llega en el enlace). */
  porTokenRestablecer(token: string): Promise<UserDto | undefined> {
    return this.usuarios.findByPasswordResetTokenHash(hashTokenRestablecer(token));
  }

  todos(): Promise<UserDto[]> {
    return this.usuarios.listAll();
  }

  crear(usuario: UserDto): Promise<UserDto> {
    return this.usuarios.save(usuario);
  }

  actualizar(usuario: UserDto): Promise<UserDto> {
    return this.usuarios.update(usuario);
  }

  /** Apunta un enlace para restablecer la contraseña de esa cuenta, que vale hasta «caduca». */
  guardarEnlaceRestablecer(userId: string, token: string, caduca: Date): Promise<void> {
    return this.usuarios.setPasswordReset({ userId, tokenHash: hashTokenRestablecer(token), expires: caduca });
  }

  cambiarClave(userId: string, passwordHash: string): Promise<void> {
    return this.usuarios.resetPassword(userId, passwordHash);
  }

  /** Borra las cuentas sin confirmar cuyo plazo ya pasó; devuelve cuántas. */
  purgarSinConfirmar(ahora: Date): Promise<number> {
    return this.usuarios.deleteExpiredUnconfirmed(ahora);
  }
}
