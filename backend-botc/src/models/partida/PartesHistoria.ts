/** Algo que se puede copiar y a lo que se puede volver (la partida, las estadísticas…). */
export interface Restaurable<I = unknown> {
  instantanea(): I;
  restaurar(instantanea: I): void;
  /** Lo que se compara para saber si ha cambiado (por defecto, la instantánea en JSON). */
  huella?(instantanea: I): string;
  /**
   * El guardarraíl (ver Historia.guardar): si en un paso ha cambiado algo de lo que
   * tiene que quedar en el diario sin que se apunte nada, qué ha cambiado; si no, null.
   */
  cambioSinHecho?(antes: I, despues: I): string | null;
}

/** Cómo está cada parte en un momento, por su nombre. */
export type Foto = Record<string, unknown>;

/**
 * Lo que la historia guarda en cada paso: la partida ('partida', de la que se lee
 * la fase) y lo que haya que deshacer con ella. Sabe copiarlo todo, compararlo y
 * devolverlo a como estaba.
 */
export class PartesHistoria {
  private readonly partes = new Map<string, Restaurable>();

  registrar<I>(nombre: string, parte: Restaurable<I>): void {
    this.partes.set(nombre, parte as Restaurable);
  }

  /** Cómo está ahora cada parte. */
  instantanea(): Foto {
    return Object.fromEntries([...this.partes].map(([nombre, parte]) => [nombre, parte.instantanea()]));
  }

  /** Devuelve cada parte a como estaba en la foto (las que no salen en ella se quedan igual). */
  restaurar(foto: Foto): void {
    for (const [nombre, parte] of this.partes) if (nombre in foto) parte.restaurar(foto[nombre]);
  }

  /** Lo que se compara para saber si ha cambiado algo entre dos fotos. */
  huella(foto: Foto): string {
    return [...this.partes].map(([nombre, parte]) => (parte.huella ? parte.huella(foto[nombre]) : JSON.stringify(foto[nombre]))).join('\n');
  }

  /** En qué fase estaba la partida (su momento, número y reinicios), si la hay. */
  fase(foto: Foto): string {
    const partida = foto.partida as { fase?: unknown } | undefined;
    return JSON.stringify(partida?.fase ?? null);
  }

  /** Lo que ha cambiado entre dos fotos sin apuntarse en el diario (ver Restaurable.cambioSinHecho). */
  cambiosSinHecho(antes: Foto, despues: Foto): string[] {
    const cambios = [...this.partes].map(([nombre, parte]) => parte.cambioSinHecho?.(antes[nombre], despues[nombre]));
    return cambios.filter((que): que is string => !!que);
  }
}
