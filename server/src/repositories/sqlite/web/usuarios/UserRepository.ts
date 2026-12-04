import type { UserDto } from '../../../../dto/web/usuarios/UserDto';
import type { RestablecerClaveDto } from '../../../../dto/web/usuarios/RestablecerClaveDto';
import type { IUserRepository } from '../../../../interfaces/repositories/web/usuarios/IUserRepository';
import { BaseBDRepository } from '../../../BaseBDRepository';

export class UserRepository extends BaseBDRepository implements IUserRepository {
  private async getUserRoles(userId: string): Promise<('editor' | 'narrador' | 'admin')[]> {
    const rows = await this.bd.todas<{ role: string }>('SELECT role FROM user_roles WHERE userId = ?', [userId]);
    return rows.map((r) => r.role as 'editor' | 'narrador' | 'admin');
  }

  private async mapRowToUser(row: any): Promise<UserDto> {
    const roles = await this.getUserRoles(row.id);
    return {
      ...row,
      isConfirmed: row.isConfirmed === 1,
      vigilanteAlerts: row.vigilanteAlerts === 1,
      estadisticasPublicas: row.estadisticasPublicas === 1,
      confirmationTokenExpires: row.confirmationTokenExpires ? new Date(row.confirmationTokenExpires) : undefined,
      passwordResetTokenHash: row.passwordResetTokenHash ?? undefined,
      passwordResetExpires: row.passwordResetExpires ? new Date(row.passwordResetExpires) : undefined,
      roles,
      createdAt: new Date(row.createdAt)
    };
  }

  async findByUsername(username: string): Promise<UserDto | undefined> {
    const cleanUsername = (username || '').trim();
    const row = await this.bd.una<any>('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', [cleanUsername]);
    if (!row) return undefined;
    return this.mapRowToUser(row);
  }


  async findById(id: string): Promise<UserDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM users WHERE id = ?', [id]);
    if (!row) return undefined;
    return this.mapRowToUser(row);
  }

  async findByIds(ids: readonly string[]): Promise<UserDto[]> {
    if (ids.length === 0) return [];
    const filas = await this.bd.todas<any>(`SELECT * FROM users WHERE id IN (${ids.map(() => '?').join(', ')})`, [...ids]);
    return Promise.all(filas.map((row) => this.mapRowToUser(row)));
  }

  async findByConfirmationToken(token: string): Promise<UserDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM users WHERE confirmationToken = ?', [token]);
    if (!row) return undefined;
    return this.mapRowToUser(row);
  }

  /** Puede haber varias cuentas con el mismo correo: se devuelven todas. */
  async findAllByEmail(email: string): Promise<UserDto[]> {
    const rows = await this.bd.todas<any>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [(email || '').trim()]);
    const users: UserDto[] = [];
    for (const row of rows) {
      users.push(await this.mapRowToUser(row));
    }
    return users;
  }

  async findByPasswordResetTokenHash(tokenHash: string): Promise<UserDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM users WHERE passwordResetTokenHash = ?', [tokenHash]);
    if (!row) return undefined;
    return this.mapRowToUser(row);
  }

  async setPasswordReset({ userId, tokenHash, expires }: RestablecerClaveDto): Promise<void> {
    await this.bd.ejecutar(
      'UPDATE users SET passwordResetTokenHash = ?, passwordResetExpires = ? WHERE id = ?',
      [tokenHash, expires.toISOString(), userId]
    );
  }

  /**
   * Cambia la contraseña y gasta el enlace de recuperación. Abrir el enlace
   * demuestra que el correo es suyo, así que de paso la cuenta queda confirmada.
   */
  async resetPassword(userId: string, passwordHash: string): Promise<void> {
    await this.bd.ejecutar(
      `UPDATE users SET
         passwordHash = ?,
         passwordResetTokenHash = NULL,
         passwordResetExpires = NULL,
         isConfirmed = 1,
         confirmationToken = NULL,
         confirmationTokenExpires = NULL
       WHERE id = ?`,
      [passwordHash, userId]
    );
  }

  /**
   * Borra las cuentas sin confirmar cuyo enlace de confirmación ya caducó, y
   * con ellas su nombre de usuario, que queda libre para otra persona. Los
   * datos que colgasen de la cuenta se van en cascada.
   */
  async deleteExpiredUnconfirmed(now: Date): Promise<number> {
    const result = await this.bd.ejecutar(
      `DELETE FROM users
       WHERE isConfirmed = 0
         AND confirmationTokenExpires IS NOT NULL
         AND confirmationTokenExpires < ?`,
      [now.toISOString()]
    );
    return result.cambios;
  }

  async listAll(): Promise<UserDto[]> {
    const rows = await this.bd.todas<any>('SELECT * FROM users');
    const users: UserDto[] = [];
    for (const row of rows) {
      users.push(await this.mapRowToUser(row));
    }
    return users;
  }

  async save(user: UserDto): Promise<UserDto> {
    await this.bd.ejecutar(
      `INSERT INTO users (id, username, realName, botcUsername, email, telegramUsername, passwordHash, profilePicture, isConfirmed, confirmationToken, confirmationTokenExpires, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        user.username,
        user.realName,
        user.botcUsername,
        user.email,
        user.telegramUsername,
        user.passwordHash,
        user.profilePicture,
        user.isConfirmed ? 1 : 0,
        user.confirmationToken || null,
        user.confirmationTokenExpires ? user.confirmationTokenExpires.toISOString() : null,
        user.createdAt.toISOString()
      ]
    );

    // Guardar roles
    if (user.roles && user.roles.length > 0) {
      for (const role of user.roles) {
        await this.bd.ejecutar('INSERT INTO user_roles (userId, role) VALUES (?, ?)', [user.id, role]);
      }
    }
    return user;
  }

  async update(user: UserDto): Promise<UserDto> {
    await this.bd.ejecutar(
      `UPDATE users SET
         username = ?,
         realName = ?,
         botcUsername = ?,
         email = ?,
         telegramUsername = ?,
         profilePicture = ?,
         isConfirmed = ?,
         confirmationToken = ?,
         confirmationTokenExpires = ?,
         vigilanteAlerts = ?,
         estadisticasPublicas = ?
       WHERE id = ?`,
      [
        user.username,
        user.realName,
        user.botcUsername,
        user.email,
        user.telegramUsername,
        user.profilePicture,
        user.isConfirmed ? 1 : 0,
        user.confirmationToken || null,
        user.confirmationTokenExpires ? user.confirmationTokenExpires.toISOString() : null,
        user.vigilanteAlerts ? 1 : 0,
        user.estadisticasPublicas ? 1 : 0,
        user.id
      ]
    );

    // Actualizar roles (borrar existentes e insertar actuales)
    await this.bd.ejecutar('DELETE FROM user_roles WHERE userId = ?', [user.id]);
    if (user.roles && user.roles.length > 0) {
      for (const role of user.roles) {
        await this.bd.ejecutar('INSERT INTO user_roles (userId, role) VALUES (?, ?)', [user.id, role]);
      }
    }
    return user;
  }
}
