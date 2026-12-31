import type { Turno } from './tiposGuiado';

/** Lo que ya se ha hecho esta noche con cada habilidad: un turno por personaje y asiento. */
export class TurnosGuiados {
  private turnos: Turno[] = [];

  de(personaje: string, asiento: string): Turno | undefined {
    return this.turnos.find((t) => t.personaje === personaje && t.asiento === asiento);
  }

  /** El turno de un asiento al que se le ha pedido que elija y aún no ha contestado. */
  esperando(asiento: string): Turno | undefined {
    return this.turnos.find((t) => t.asiento === asiento && t.estado === 'esperando');
  }

  guardar(turno: Turno): void {
    this.turnos = [...this.turnos.filter((t) => !(t.personaje === turno.personaje && t.asiento === turno.asiento)), turno];
  }

  /** Los asientos con turno de su propia habilidad (no los de 'esbirros' y 'demonios'). */
  conHabilidadPropia(): string[] {
    return this.turnos.filter((t) => t.personaje !== 'esbirros' && t.personaje !== 'demonios').map((t) => t.asiento);
  }

  todos(): Turno[] {
    return this.turnos;
  }

  /** Pasan a ser esos (sin ninguno: se empieza de cero). */
  cargar(turnos: Turno[] = []): void {
    this.turnos = turnos;
  }
}
