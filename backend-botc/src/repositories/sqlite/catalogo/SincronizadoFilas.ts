/** La fila de un MAX(sincronizadoEn) AS ultima. */
export interface FilaUltima {
  ultima: string | null;
}

/** Cuándo se sincronizó algo del catálogo por última vez, de fila a fecha. */
export class SincronizadoFilas {
  /** null si no hay ninguno. */
  fecha(fila: FilaUltima | undefined): Date | null {
    return fila?.ultima ? new Date(fila.ultima) : null;
  }
}
