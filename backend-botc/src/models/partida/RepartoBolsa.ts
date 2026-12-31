import { barajar } from './azar';
import type { Bolsa } from './Bolsa';
import { repartoPara } from './distribucion';
import { identidadDe } from './entornoGrimorio';
import type { Jugador } from './Jugador';
import type { EntornoBolsa } from './tiposBolsa';
import type { Distribucion } from './tiposPartida';

/** El reparto de las fichas de la bolsa entre los asientos: cuántos juegan, cuántos de cada tipo tocan y a quién le toca qué. */
export class RepartoBolsa {
  constructor(
    private readonly entorno: EntornoBolsa,
    private readonly bolsa: Pick<Bolsa, 'fichas' | 'contiene' | 'viajeros'>,
  ) {}

  /** Si el de ese asiento es de verdad un viajero (un Aprendiz con la ficha de un aldeano sigue siéndolo). */
  private esViajero(jugador: Jugador): boolean {
    const id = identidadDe(jugador);
    return !!id && this.entorno.esViajero(id);
  }

  /**
   * Si en un asiento hay un viajero puesto a mano: ese asiento no entra en el
   * reparto. Uno que esté en la bolsa no cuenta (salió del reparto, y al repartir
   * otra vez puede tocarle a otro).
   */
  llevaViajero(jugador: Jugador): boolean {
    return this.esViajero(jugador) && !this.bolsa.contiene(identidadDe(jugador) ?? '');
  }

  /**
   * El reparto de la partida: los jugadores (asientos, sin los viajeros: los
   * puestos a mano y los de la bolsa) y cuántos de cada tipo (ver repartoPara).
   */
  distribucion(): Distribucion {
    const plaza = this.entorno.plaza();
    const viajeros = plaza.filter((a) => this.llevaViajero(a)).length + this.bolsa.viajeros();
    const jugadores = Math.max(0, plaza.length - viajeros);
    const r = repartoPara(jugadores);
    const tipos = { aldeanos: r?.aldeanos ?? null, forasteros: r?.forasteros ?? null, esbirros: r?.esbirros ?? null, demonios: r?.demonios ?? null };
    return { jugadores, viajeros, ...this.vivos(jugadores, viajeros), ...tipos };
  }

  /**
   * De esos jugadores y viajeros, los vivos: sin los muertos con sudario (público; la
   * muerte pendiente aún no cuenta). Un viajero de la bolsa aún sin repartir está vivo.
   */
  private vivos(jugadores: number, viajeros: number): Pick<Distribucion, 'jugadoresVivos' | 'viajerosVivos'> {
    const muertos = this.entorno.plaza().filter((a) => a.muerto);
    const viajerosMuertos = muertos.filter((a) => this.esViajero(a)).length;
    const jugadoresVivos = Math.max(0, jugadores - (muertos.length - viajerosMuertos));
    return { jugadoresVivos, viajerosVivos: Math.max(0, viajeros - viajerosMuertos) };
  }

  /** Cuántos personajes hay que meter en la bolsa: uno por asiento sin viajero puesto a mano (los de la bolsa, también). */
  fichasParaRepartir(): number {
    return this.entorno.plaza().filter((a) => !this.llevaViajero(a)).length;
  }

  /**
   * Reparte al azar los personajes de la bolsa (también sus viajeros) entre los
   * asientos que no llevan un viajero puesto a mano (tiene que haber tantos como
   * asientos; no lo comprueba). El alineamiento vuelve a ser el de su tipo. La
   * bolsa se queda como estaba.
   */
  repartir(): void {
    const jugadores = this.entorno.plaza().filter((a) => !this.llevaViajero(a));
    const personajes = this.entorno.reglas(jugadores, barajar(this.bolsa.fichas(), this.entorno.azar));
    jugadores.forEach((a, i) => this.entorno.darPersonaje(a.id, personajes[i] ?? null));
  }
}
