import type { PapelesSala } from './PapelesSala';

/**
 * Quién ha pedido ser narrador en una sala que ya lo tiene: un narrador lo acepta
 * (pasa a narrar con él) o lo rechaza. La petición se va al responderla o si pasa
 * a narrar por otra vía. No comprueba permisos.
 */
export class SolicitudesNarrador {
  private readonly pendientes = new Set<string>();

  constructor(private readonly papeles: PapelesSala) {
    papeles.alCambiarRol((id) => this.alCambiarRol(id));
  }

  pide(participanteId: string): boolean {
    return this.pendientes.has(participanteId);
  }

  pedir(participanteId: string): void {
    this.pendientes.add(participanteId);
  }

  /** Un narrador responde: aceptado, pasa a narrador. Devuelve el error, si lo hay. */
  responder(participanteId: string, aceptar: boolean): string | null {
    if (!this.pendientes.delete(participanteId)) return 'Esa persona ya no lo está pidiendo.';
    return aceptar ? this.papeles.nombrarNarrador(participanteId) : null;
  }

  /** Quien ya narra no pide nada. */
  private alCambiarRol(participanteId: string): void {
    if (this.papeles.narradores().some((p) => p.id === participanteId)) this.pendientes.delete(participanteId);
  }
}
