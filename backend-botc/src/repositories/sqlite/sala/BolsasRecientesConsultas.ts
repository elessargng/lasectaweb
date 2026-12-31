import type { Consulta } from '@lasecta/backend-comun/database/Consulta';

/** El SQL de las bolsas recientes del narrador virtual (tabla narrador_bolsas_recientes). */
export class BolsasRecientesConsultas {
  de(userId: string, cuantas: number): Consulta {
    return { sql: 'SELECT personajes FROM narrador_bolsas_recientes WHERE userId = ? ORDER BY id DESC LIMIT ?', parametros: [userId, cuantas] };
  }

  apuntar(userId: string, personajes: string): Consulta {
    return {
      sql: 'INSERT INTO narrador_bolsas_recientes (userId, personajes, creadaEn) VALUES (?, ?, ?)',
      parametros: [userId, personajes, new Date().toISOString()],
    };
  }

  /** Borra las suyas que no están entre las `cuantas` últimas. */
  recortar(userId: string, cuantas: number): Consulta {
    return {
      sql: `DELETE FROM narrador_bolsas_recientes WHERE userId = ? AND id NOT IN
              (SELECT id FROM narrador_bolsas_recientes WHERE userId = ? ORDER BY id DESC LIMIT ?)`,
      parametros: [userId, userId, cuantas],
    };
  }
}
