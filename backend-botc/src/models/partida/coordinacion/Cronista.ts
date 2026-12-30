import type { Sala } from '../../sala/Sala';
import type { AsientoDiario, FotoAsiento, HechoDiario } from '../diario';
import type { Diario } from '../eventos';
import { identidadDe } from '../Grimorio';
import type { Jugador } from '../Jugador';
import type { Partida } from '../Partida';
import { votaciones as votacionesDe } from '../proyecciones/votaciones';
import type { RegistroVotacion } from '../tiposPartida';

type Piezas = Pick<Partida, 'registro' | 'fases' | 'grimorio' | 'reglas'>;

/** Quien apunta en el diario lo que pasa en la partida: los hechos, y los asientos y la plaza tal como se apuntan. */
export class Cronista {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /** Apunta algo que pasa en la partida en su diario (ver Registro): todo, en cualquier fase. */
  anotar(hecho: HechoDiario): void {
    this.p.registro.anotar(hecho, this.p.fases.actual());
  }

  /** El registro de nominaciones y votaciones de la partida, en el orden en que se nominó (ver proyecciones/votaciones). */
  votaciones(): RegistroVotacion[] {
    return votacionesDe(this.p.registro.hechos());
  }

  /** El diario, para las piezas que apuntan lo que se hace con ellas. */
  diario(): Diario {
    return { anotar: (hecho) => this.anotar(hecho), asiento: (jugadorId) => this.asiento(jugadorId) };
  }

  /** Un asiento para el diario: su número, su id y quien se sienta ahora (su nombre y su cuenta). */
  asiento(jugadorId: string): AsientoDiario {
    const plaza = this.sala.plaza.jugadores();
    const i = plaza.findIndex((a) => a.id === jugadorId);
    const ocupante = plaza[i]?.participanteId ?? null;
    return { numero: i + 1, nombre: this.nombreDe(ocupante), id: jugadorId, userId: this.cuentaDe(ocupante) };
  }

  /** El id de usuario de un participante con cuenta, o null (invitado, o ya no está). */
  cuentaDe(participanteId: string | null): string | null {
    return this.sala.participantes.cuentaDe(participanteId);
  }

  cuentaDelAsiento(jugadorId: string): string | null {
    return this.cuentaDe(this.sala.plaza.jugadores().find((a) => a.id === jugadorId)?.participanteId ?? null);
  }

  /** Cómo está ahora la plaza, asiento a asiento (para el diario). */
  plaza(): FotoAsiento[] {
    return this.sala.plaza.jugadores().map((a, i) => ({ ...this.quienEs(a, i + 1), ...this.queLleva(a) }));
  }

  private nombreDe(participanteId: string | null): string | null {
    return participanteId ? (this.sala.participantes.buscar(participanteId)?.nombre ?? null) : null;
  }

  private quienEs(a: Jugador, numero: number): Pick<FotoAsiento, 'id' | 'numero' | 'nombre' | 'userId'> {
    return { id: a.id, numero, nombre: this.nombreDe(a.participanteId), userId: this.cuentaDe(a.participanteId) };
  }

  private queLleva(a: Jugador): Omit<FotoAsiento, 'id' | 'numero' | 'nombre' | 'userId'> {
    const personaje = identidadDe(a);
    return {
      personaje,
      ficha: a.personaje && a.personaje !== personaje ? a.personaje : null,
      alineamiento: this.p.grimorio.fichas.alineamiento(a),
      muerto: a.muerto,
      droison: this.p.reglas.droison(a) ?? null,
    };
  }
}
