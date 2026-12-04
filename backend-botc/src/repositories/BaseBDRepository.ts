import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import { conexionBD } from '../database/conexionBD';

/**
 * La base de los repositorios que guardan en la base de datos: les da la conexión
 * (la de siempre, o la que se les pase), sin saber de qué motor es. No es un
 * repositorio: no tiene contrato ni datos propios.
 */
export abstract class BaseBDRepository {
  constructor(protected readonly bd: IConexionBD = conexionBD()) {}
}
