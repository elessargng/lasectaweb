import { barajar, type Azar } from './azar';
import type { ReglasBolsa } from './ReglasBolsa';
import type { BolsaAlAzar, PersonajeParaBolsa } from './tiposBolsa';
import type { Distribucion } from './tiposPartida';

const ids = (lista: readonly PersonajeParaBolsa[]) => lista.map((p) => p.id);

/** Los personajes entre los que se sortea: se eligen por tipo, al azar, y se apunta de qué tipos no hay bastantes. */
class Saco<P extends PersonajeParaBolsa> {
  private readonly faltan = new Set<string>();

  constructor(
    private readonly personajes: readonly P[],
    private readonly azar: Azar,
  ) {}

  elegir(tipo: string, cuantos: number): P[] {
    const candidatos = this.personajes.filter((p) => p.tipo === tipo);
    if (candidatos.length < cuantos) this.faltan.add(tipo);
    return barajar(candidatos, this.azar).slice(0, cuantos);
  }

  escasos(): string[] {
    return [...this.faltan];
  }
}

/** El sorteo de una bolsa, como se hace a mano. */
export class SorteoBolsa {
  constructor(private readonly reglas: ReglasBolsa) {}

  /**
   * Sortea una bolsa con estos personajes, como se hace a mano: primero los
   * demonios, luego los esbirros (los que toquen con los demonios elegidos: puede
   * que ninguno), luego los forasteros y por último los aldeanos. Así los poderes de
   * los ya elegidos (y de los NPCs, como el Centinela) se cuentan al elegir lo
   * siguiente (ver ReglasBolsa.ajustar). Los que no van en la bolsa (noVa), si salen,
   * no van: en su lugar, un aldeano más. No toca la bolsa. Sin reparto (menos de 5 jugadores), null.
   */
  sortear<P extends PersonajeParaBolsa>(personajes: readonly P[], distribucion: Distribucion, npcs: readonly string[], azar: Azar): BolsaAlAzar<P> | null {
    if (!this.reglas.hayReparto(distribucion)) return null;
    const saco = new Saco(personajes, azar);
    const malos = this.malos(saco, distribucion, npcs);
    const ajustado = this.reglas.ajustar(distribucion, [...ids(malos), ...npcs]);
    const elegidos = [...malos, ...saco.elegir('outsider', ajustado.forasteros ?? 0)];
    const fuera = elegidos.filter((p) => this.reglas.noVa(p.id)).map((p) => ({ personaje: p, falta: p.tipo }));
    const buenos = saco.elegir('townsfolk', (ajustado.aldeanos ?? 0) + fuera.length);
    return { personajes: ids([...elegidos.filter((p) => !this.reglas.noVa(p.id)), ...buenos]), fuera, escasos: saco.escasos() };
  }

  /** Los demonios y, con ellos ya elegidos, los esbirros que toquen. */
  private malos<P extends PersonajeParaBolsa>(saco: Saco<P>, distribucion: Distribucion, npcs: readonly string[]): P[] {
    const demonios = saco.elegir('demon', distribucion.demonios ?? 0);
    const conDemonios = this.reglas.ajustar(distribucion, [...ids(demonios), ...npcs]);
    return [...demonios, ...saco.elegir('minion', conDemonios.esbirros ?? 0)];
  }
}
