/** Los recordatorios del orden de noche cambiados a mano (ver SalaDto.recordatoriosNoche). */
export class RecordatoriosNoche {
  private recordatorios: Record<string, boolean> = {};

  constructor(private readonly estaEnElGuion: (personajeId: string) => boolean) {}

  todos(): Record<string, boolean> {
    return { ...this.recordatorios };
  }

  /**
   * Pone (true) o quita (false) a mano la ficha recordatorio de una fila del orden
   * de noche: un personaje del guion, 'esbirros' o 'demonios'. Devuelve el error, si lo hay.
   */
  cambiar(id: string, activo: boolean): string | null {
    if (id !== 'esbirros' && id !== 'demonios' && !this.estaEnElGuion(id)) return 'Ese personaje no está en el guion.';
    this.recordatorios[id] = activo;
    return null;
  }

  olvidar(): void {
    this.recordatorios = {};
  }

  instantanea(): Record<string, boolean> {
    return { ...this.recordatorios };
  }

  restaurar(recordatorios: Record<string, boolean>): void {
    this.recordatorios = { ...recordatorios };
  }
}
