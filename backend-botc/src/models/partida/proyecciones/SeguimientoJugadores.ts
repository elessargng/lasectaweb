import type { Alineamiento } from '../alineamiento';
import { causaCuenta } from '../causasFin';
import type { EntradaDiario, FotoAsiento } from '../diario';
import type { RegistroJugador } from './resumenPartida';

type Entrada<T extends EntradaDiario['tipo']> = Extract<EntradaDiario, { tipo: T }>;
type Cuenta = 'nominaciones' | 'nominado' | 'votos' | 'ejecutado';
type Usuario = string | null | undefined;

/** Lo que se va sabiendo de un jugador con cuenta al recorrer el diario. */
interface Seguido {
  roles: string[];
  alineamientoInicial: Alineamiento | null;
  /** Cómo se le vio por última vez en la plaza. */
  ultima: FotoAsiento;
  nominaciones: number;
  nominado: number;
  votos: number;
  ejecutado: number;
}

/** Lo de un jugador al acabar. Cada logro, de quien llevaba ese personaje (o del esbirro elegido); los que exigen ganar, solo si ha ganado. */
function registroDe(userId: string, s: Seguido, { ganador, causas }: Entrada<'final'>): RegistroJugador {
  const final = s.ultima;
  const gano = final.alineamiento === ganador;
  const suyas = causas.filter((c) => (c.userId !== undefined ? c.userId === userId : s.roles.includes(c.id) || final.personaje === c.id));
  const como = { rolFinal: s.roles[s.roles.length - 1] ?? final.personaje, alineamientoInicial: s.alineamientoInicial, alineamientoFinal: final.alineamiento };
  const cuentas = { nominaciones: s.nominaciones, nominado: s.nominado, votos: s.votos, ejecutado: s.ejecutado };
  const logros = suyas.filter((c) => causaCuenta(c.id, gano)).map((c) => c.id);
  return { userId, roles: s.roles, ...como, gano: final.alineamiento ? gano : null, vivo: !final.muerto, causas: logros, ...cuentas };
}

/**
 * Lo de cada jugador con cuenta, siguiendo el diario de una partida. Cada uno cuenta
 * desde que se le ve en la plaza (al empezar la partida, la primera noche, o al
 * empezar un día, si se sentó después). Un rol cuenta como jugado si empieza la
 * partida o un día con él (los cambios de la noche, no). Lo ejecuta la plaza si se
 * le ejecuta (una vez) o, si ese día no se ha ejecutado a nadie, si lleva la
 * calavera al caer la noche. Si se reinicia una votación, los votos contados en
 * ella no valen.
 */
export class SeguimientoJugadores {
  private readonly seguidos = new Map<string, Seguido>();
  private empezada = false;
  /** Las cuentas que han votado en la votación de ahora. */
  private votantes: Usuario[] = [];
  /** Hoy ya se ha ejecutado a alguien. */
  private ejecutadoHoy = false;

  leer(e: EntradaDiario): void {
    if (e.tipo === 'anochece') this.anochece(e);
    if (e.tipo === 'amanece') this.amanece(e);
    if (e.tipo === 'nominacion') this.nominacion(e);
    if (e.tipo === 'voto') this.voto(e.asiento.userId);
    if (e.tipo === 'reinicioVotacion') this.reinicio();
    if (e.tipo === 'ejecucion') this.ejecucion(e.asiento.userId);
  }

  /** Los que siguen en la mesa, como acaban (su rol no cuenta como jugado: no empieza un día); los que se fueron antes, como se les vio por última vez. */
  jugadores(fin: Entrada<'final'>): RegistroJugador[] {
    for (const foto of this.empezada ? fin.plaza : []) {
      const s = foto.userId ? this.seguidos.get(foto.userId) : undefined;
      if (s) s.ultima = foto;
    }
    return [...this.seguidos].map(([userId, s]) => registroDe(userId, s, fin));
  }

  /** Se le ve en la plaza al empezar la partida o un día: ese rol cuenta como jugado. */
  private ver(foto: FotoAsiento): void {
    if (!foto.userId) return;
    const nuevo = { roles: [], alineamientoInicial: foto.alineamiento, ultima: foto, nominaciones: 0, nominado: 0, votos: 0, ejecutado: 0 };
    const s = this.seguidos.get(foto.userId) ?? nuevo;
    this.seguidos.set(foto.userId, s);
    s.ultima = foto;
    if (foto.personaje && !s.roles.includes(foto.personaje)) s.roles.push(foto.personaje);
  }

  private contar(userId: Usuario, que: Cuenta, cuanto = 1): void {
    const s = userId ? this.seguidos.get(userId) : undefined;
    if (s) s[que] = Math.max(0, s[que] + cuanto);
  }

  private anochece(e: Entrada<'anochece'>): void {
    if (!e.desdePreparacion && this.empezada) {
      if (e.calavera && !this.ejecutadoHoy) this.contar(e.calavera.userId, 'ejecutado');
      return;
    }
    this.seguidos.clear();
    this.empezada = true;
    for (const foto of e.plaza) this.ver(foto);
  }

  private amanece(e: Entrada<'amanece'>): void {
    this.ejecutadoHoy = false;
    for (const foto of this.empezada ? e.plaza : []) this.ver(foto);
  }

  private nominacion(e: Entrada<'nominacion'>): void {
    this.votantes = [];
    if (e.expulsion) return;
    this.contar(e.asiento.userId, 'nominaciones');
    this.contar(e.objetivo.userId, 'nominado');
  }

  private voto(userId: Usuario): void {
    this.votantes.push(userId);
    this.contar(userId, 'votos');
  }

  private reinicio(): void {
    for (const userId of this.votantes) this.contar(userId, 'votos', -1);
    this.votantes = [];
  }

  private ejecucion(userId: Usuario): void {
    this.ejecutadoHoy = true;
    this.contar(userId, 'ejecutado');
  }
}
