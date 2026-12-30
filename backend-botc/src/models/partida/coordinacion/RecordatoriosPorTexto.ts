import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'guion' | 'grimorio'>;

/** Los recordatorios que ponen las reglas, que los dicen por su texto (en el original). */
export class RecordatoriosPorTexto {
  constructor(private readonly p: Piezas) {}

  /** Pone un recordatorio de un personaje por su texto, único en la plaza (ver recordatorioQueSobra). */
  poner(jugadorId: string, personajeId: string, texto: string): void {
    const { recordatorios } = this.p.grimorio;
    const puesto = this.deTexto(personajeId, texto);
    if (!puesto) return;
    const sobra = recordatorios.recordatorioQueSobra(jugadorId, personajeId, puesto.indice);
    if (sobra) recordatorios.quitarRecordatorio(sobra.jugadorId, sobra.recordatorioId);
    recordatorios.ponerRecordatorio(jugadorId, puesto);
  }

  /** El de un personaje que funciona con las ejecuciones (ver Reglas); `unico`: se le quita a quien lo llevara. */
  alEjecutar(jugadorId: string, { personaje, texto, unico }: { personaje: string; texto: string; unico?: boolean }): void {
    const puesto = this.deTexto(personaje, texto);
    if (!puesto) return;
    if (unico) this.p.grimorio.recordatorios.quitarDeTodas(personaje, puesto.indice);
    this.p.grimorio.recordatorios.ponerRecordatorio(jugadorId, puesto);
  }

  private deTexto(personaje: string, texto: string): { personaje: string; indice: number; texto: string } | null {
    const textos = this.p.guion.personaje(personaje)?.recordatorios ?? [];
    const indice = textos.findIndex((t) => t.toLowerCase() === texto.toLowerCase());
    return indice < 0 ? null : { personaje, indice, texto: textos[indice] };
  }
}
