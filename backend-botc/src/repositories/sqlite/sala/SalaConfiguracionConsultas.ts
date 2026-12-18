import type { Consulta } from '@lasecta/backend-comun/database/Consulta';

/** El SQL de la configuración de la sala de cada usuario (tablas sala_configuracion y sala_perfiles). */
export class SalaConfiguracionConsultas {
  actual(userId: string): Consulta {
    return { sql: 'SELECT datos FROM sala_configuracion WHERE userId = ?', parametros: [userId] };
  }

  guardarActual(userId: string, datos: string): Consulta {
    return {
      sql: `INSERT INTO sala_configuracion (userId, datos, actualizadoEn) VALUES (?, ?, ?)
            ON CONFLICT(userId) DO UPDATE SET datos = excluded.datos, actualizadoEn = excluded.actualizadoEn`,
      parametros: [userId, datos, new Date().toISOString()],
    };
  }

  /** Sus perfiles, por nombre (sin distinguir mayúsculas). */
  perfiles(userId: string): Consulta {
    return { sql: 'SELECT id, nombre, datos, actualizadoEn FROM sala_perfiles WHERE userId = ? ORDER BY nombre COLLATE NOCASE', parametros: [userId] };
  }

  contarPerfiles(userId: string): Consulta {
    return { sql: 'SELECT COUNT(*) AS n FROM sala_perfiles WHERE userId = ?', parametros: [userId] };
  }

  perfil(userId: string, nombre: string): Consulta {
    return { sql: 'SELECT 1 FROM sala_perfiles WHERE userId = ? AND nombre = ?', parametros: [userId, nombre] };
  }

  /** Si ya tiene uno con ese nombre, lo sustituye. */
  guardarPerfil(userId: string, nombre: string, datos: string): Consulta {
    return {
      sql: `INSERT INTO sala_perfiles (userId, nombre, datos, actualizadoEn) VALUES (?, ?, ?, ?)
            ON CONFLICT(userId, nombre) DO UPDATE SET nombre = excluded.nombre, datos = excluded.datos, actualizadoEn = excluded.actualizadoEn`,
      parametros: [userId, nombre, datos, new Date().toISOString()],
    };
  }

  borrarPerfil(userId: string, id: number): Consulta {
    return { sql: 'DELETE FROM sala_perfiles WHERE id = ? AND userId = ?', parametros: [id, userId] };
  }
}
