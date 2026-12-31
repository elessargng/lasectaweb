/**
 * Lo común de los repositorios que guardan registros enteros (crear, leer, listar,
 * cambiar y borrar). Lo extiende cada IXRepository que lo sea, con sus tipos (lo que
 * se guarda y el detalle que se lee) y lo suyo propio; los que no son así, no.
 */
export interface IBaseCRUDRepository<T, Detalle, Id = string> {
  /** Guarda uno nuevo y devuelve su id. */
  crear(datos: T): Promise<Id>;
  /** Uno, o null si no existe. */
  uno(id: Id): Promise<Detalle | null>;
  listar(): Promise<Detalle[]>;
  /** Cambia uno que ya existe. */
  cambiar(id: Id, datos: T): Promise<void>;
  borrar(id: Id): Promise<void>;
}
