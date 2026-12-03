import type { RoleRequestDto } from '../../../../dto/web/usuarios/RoleRequestDto';
import type { IRoleRequestRepository } from '../../../../interfaces/repositories/web/usuarios/IRoleRequestRepository';
import { BaseBDRepository } from '../../../BaseBDRepository';

export class RoleRequestRepository extends BaseBDRepository implements IRoleRequestRepository {
  async save(req: RoleRequestDto): Promise<RoleRequestDto> {
    await this.bd.ejecutar(
      `INSERT INTO role_requests (id, userId, requestedRole, status, createdAt)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.id,
        req.userId,
        req.requestedRole,
        req.status,
        req.createdAt.toISOString()
      ]
    );
    return req;
  }

  async findById(id: string): Promise<RoleRequestDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM role_requests WHERE id = ?', [id]);
    if (!row) return undefined;
    return {
      ...row,
      createdAt: new Date(row.createdAt)
    };
  }

  async listPending(): Promise<RoleRequestDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT r.*, u.username, u.realName
       FROM role_requests r
       JOIN users u ON r.userId = u.id
       WHERE r.status = 'pending'
       ORDER BY r.createdAt ASC`
    );
    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      username: row.username,
      realName: row.realName,
      requestedRole: row.requestedRole as 'editor' | 'narrador',
      status: row.status as 'pending' | 'approved' | 'rejected',
      createdAt: new Date(row.createdAt)
    }));
  }

  async listAllForUser(userId: string): Promise<RoleRequestDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT * FROM role_requests WHERE userId = ? ORDER BY createdAt DESC`,
      [userId]
    );
    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      requestedRole: row.requestedRole as 'editor' | 'narrador',
      status: row.status as 'pending' | 'approved' | 'rejected',
      createdAt: new Date(row.createdAt)
    }));
  }

  async update(req: RoleRequestDto): Promise<RoleRequestDto> {
    await this.bd.ejecutar(
      `UPDATE role_requests SET status = ? WHERE id = ?`,
      [req.status, req.id]
    );
    return req;
  }
}
