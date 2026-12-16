import type { Consulta } from '@lasecta/backend-comun/database/Consulta';
import type { SalaAbiertaDto } from '../../../dto/sala/SalaAbiertaDto';

/** El SQL de las salas abiertas (tabla salas: una fila por sala, con su partida en curso). */
export class SalaConsultas {
  todas(): Consulta {
    return { sql: 'SELECT nombre, creadaPor, creada FROM salas ORDER BY creada, nombre', parametros: [] };
  }

  crear({ nombre, creadaPor, creada }: SalaAbiertaDto): Consulta {
    return { sql: 'INSERT INTO salas (nombre, creadaPor, creada) VALUES (?, ?, ?)', parametros: [nombre, creadaPor, creada] };
  }

  borrar(nombre: string): Consulta {
    return { sql: 'DELETE FROM salas WHERE nombre = ?', parametros: [nombre] };
  }

  partida(sala: string): Consulta {
    return { sql: 'SELECT version, datos FROM salas WHERE nombre = ? AND datos IS NOT NULL', parametros: [sala] };
  }

  guardarPartida(sala: string, version: number, datos: string): Consulta {
    return {
      sql: 'UPDATE salas SET version = ?, datos = ?, actualizada = ? WHERE nombre = ?',
      parametros: [version, datos, new Date().toISOString(), sala],
    };
  }
}
