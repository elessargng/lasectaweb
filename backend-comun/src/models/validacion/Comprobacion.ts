/** Lo que sale de comprobar algo: sus errores (ninguno, si vale). */
export interface ResultadoComprobacion {
  errores: string[];
}

/**
 * Una comprobación de algo que llega (lo que se pide crear, cambiar…). Se encadenan
 * con `y` y se hacen todas, juntando los errores, en lugar de ir cortando con ifs:
 *
 *   new NombreLibre(todas).y(new MadreValida(todas)).comprobar(peticion)
 *
 * Cada una dice solo lo suyo (`error`): una comprobación, una regla.
 */
export abstract class Comprobacion<T> {
  private readonly siguientes: Comprobacion<T>[] = [];

  /** Añade otra comprobación detrás de esta (y de las que ya tenga). */
  y(otra: Comprobacion<T>): this {
    this.siguientes.push(otra);
    return this;
  }

  /** Los errores de esta comprobación y de las que lleva detrás, en orden. */
  comprobar(valor: T): ResultadoComprobacion {
    const propio = this.error(valor);
    const siguientes = this.siguientes.flatMap((otra) => otra.comprobar(valor).errores);
    return { errores: propio === null ? siguientes : [propio, ...siguientes] };
  }

  /** El error de esta regla, o null si se cumple. */
  protected abstract error(valor: T): string | null;
}
