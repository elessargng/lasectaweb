import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import type { Consulta } from '@lasecta/backend-comun/database/Consulta';
import type { ResultadoEjecucionDto } from '@lasecta/backend-comun/dto/database/ResultadoEjecucionDto';
import { conexionBD } from '../database/conexionBD';

/**
 * La base de los repositorios que guardan en la base de datos: les da la conexión
 * (la de siempre, o la que se les pase), sin saber de qué motor es, y les pide las
 * consultas que escriben sus clases XConsultas. No es un repositorio: no tiene
 * contrato ni datos propios.
 */
export abstract class BaseBDRepository {
  constructor(private readonly bd: IConexionBD = conexionBD()) {}

  /** Todas las filas. */
  protected todasDe<T>({ sql, parametros }: Consulta): Promise<T[]> {
    return this.bd.todas<T>(sql, parametros);
  }

  /** La primera fila, o undefined si no hay ninguna. */
  protected unaDe<T>({ sql, parametros }: Consulta): Promise<T | undefined> {
    return this.bd.una<T>(sql, parametros);
  }

  protected ejecutar({ sql, parametros }: Consulta): Promise<ResultadoEjecucionDto> {
    return this.bd.ejecutar(sql, parametros);
  }

  /** Todas seguidas y de una vez: si una falla, no se queda ninguna. */
  protected enTransaccion(consultas: Consulta[]): Promise<void> {
    return this.bd.transaccion(async (bd) => {
      for (const { sql, parametros } of consultas) await bd.ejecutar(sql, parametros);
    });
  }
}
