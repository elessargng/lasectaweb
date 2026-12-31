import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { PartidaGuardada } from './puertos';

/**
 * Recuperada la sala tras un reinicio: el asiento (o el papel de narrador) de cada
 * cuenta, hasta que vuelve a entrar.
 */
export class ReservasSala {
  private readonly reservas = new Map<string, { asiento: string | null; narrador: boolean }>();

  constructor(private readonly juego: SalaDeJuego) {}

  /** Apunta de quién era cada asiento y quién narraba. */
  apuntar({ asientos, narradores }: Pick<PartidaGuardada, 'asientos' | 'narradores'>): void {
    for (const a of asientos) if (a.userId) this.reservas.set(a.userId, { asiento: a.id, narrador: false });
    for (const userId of narradores) this.reservas.set(userId, { asiento: null, narrador: true });
  }

  /** La cuenta de quien tenía ese asiento y aún no ha vuelto, o null. */
  deAsiento(asientoId: string): string | null {
    return [...this.reservas].find(([, r]) => r.asiento === asientoId)?.[0] ?? null;
  }

  /** Las cuentas de quienes narraban y aún no han vuelto. */
  narradores(): string[] {
    return [...this.reservas].filter(([, r]) => r.narrador).map(([userId]) => userId);
  }

  /**
   * Quien entra con su cuenta vuelve a su asiento o a narrar (si sigue libre).
   * Devuelve si con él ya han vuelto todos los que tenían asiento.
   */
  volver(participanteId: string): boolean {
    const cuenta = this.juego.sala.participantes.cuentaDe(participanteId);
    const reserva = cuenta ? this.reservas.get(cuenta) : undefined;
    if (!cuenta || !reserva) return false;
    this.reservas.delete(cuenta);
    if (reserva.narrador) this.juego.sala.participantes.papeles.cambiarRol(participanteId, 'narrador');
    else if (reserva.asiento) this.juego.sala.sentar(participanteId, reserva.asiento);
    return ![...this.reservas.values()].some((r) => r.asiento);
  }
}
