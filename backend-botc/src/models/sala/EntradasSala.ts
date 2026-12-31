import type { Entrada, Participante } from './participante';

/**
 * Las entradas de la sala, cada una por su clave: el id de cliente, propio y secreto,
 * que trae cada navegador (o el de su conexión, o el de un narrador virtual).
 */
export class EntradasSala {
  private readonly porClave = new Map<string, Entrada>();

  /** Todas, por orden de llegada. */
  todas(): Entrada[] {
    return [...this.porClave.values()];
  }

  /** Todas, con su clave. */
  conClave(): [string, Entrada][] {
    return [...this.porClave.entries()];
  }

  de(clave: string): Entrada | undefined {
    return this.porClave.get(clave);
  }

  /** La de un participante, por su id público. */
  porId(participanteId: string): Entrada | undefined {
    return this.todas().find((e) => e.participante.id === participanteId);
  }

  participante(id: string): Participante | undefined {
    return this.porId(id)?.participante;
  }

  /** Si alguien que cumple eso ya se muestra con ese nombre (sin distinguir mayúsculas). */
  nombreUsado(nombre: string, cuenta: (p: Participante) => boolean = () => true): boolean {
    const buscado = nombre.toLocaleLowerCase('es');
    return this.todas().some((e) => cuenta(e.participante) && e.participante.nombre.toLocaleLowerCase('es') === buscado);
  }

  poner(clave: string, entrada: Entrada): void {
    this.porClave.set(clave, entrada);
  }

  /** Sale de la sala; si se le estaba esperando, ya no. */
  quitar(clave: string): void {
    const entrada = this.porClave.get(clave);
    if (entrada?.expulsion) clearTimeout(entrada.expulsion);
    this.porClave.delete(clave);
  }
}
