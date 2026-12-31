import { esTeensy, type Cuentas, type PoderBolsa, type PoderDe } from './tiposBolsa';
import type { Distribucion } from './tiposPartida';

/** El reparto sin los ajustes de forasteros y los poderes de los presentes (sin repetir), los de teensy ya aplicados. */
interface ConPoderes {
  cuentas: Cuentas;
  poderes: PoderBolsa[];
}

/** Cuántos forasteros puede haber con esos poderes (de menos a más), o 'libre'. */
function forasterosPosibles({ cuentas, poderes }: ConPoderes): number[] | 'libre' {
  const opciones = poderes.flatMap((p) => (p.forasteros ? [p.forasteros] : []));
  const fijas = opciones.filter((o): o is number[] => o !== 'libre');
  if (fijas.length < opciones.length) return 'libre';
  // Los forasteros que puede haber de más o de menos: la suma de lo de cada personaje
  const desvios = fijas.reduce((ds, os) => [...new Set(ds.flatMap((d) => os.map((o) => d + o)))], [0]);
  const caben = (f: number) => f >= 0 && f <= cuentas.aldeanos + cuentas.forasteros;
  return desvios.map((d) => cuentas.forasteros + d).filter(caben).sort((a, b) => a - b);
}

/** «0», «0 o 1», «0, 1 o 2». */
const enumerar = (numeros: number[]) =>
  numeros.length <= 1 ? String(numeros[0] ?? 0) : `${numeros.slice(0, -1).join(', ')} o ${numeros[numeros.length - 1]}`;

/** Cuántos hay de un tipo (townsfolk, outsider, minion, demon). */
type Hay = (tipo: string) => number;

const noSon = (nombre: string, hay: number, deberian: string | number) => `${nombre}: ${hay}; deberían ser ${deberian}`;

/** Lo que no cuadra de los esbirros y los demonios. */
function problemasDeMalos({ cuentas }: ConPoderes, hay: Hay): string[] {
  const esbirros = hay('minion') === cuentas.esbirros ? [] : [noSon('Esbirros', hay('minion'), cuentas.esbirros)];
  const demonios = hay('demon') === cuentas.demonios ? [] : [noSon('Demonios', hay('demon'), cuentas.demonios)];
  return [...esbirros, ...demonios];
}

/** Lo que no cuadra de los aldeanos y los forasteros. */
function problemasDeBuenos(base: ConPoderes, hay: Hay): string[] {
  const buenos = base.cuentas.aldeanos + base.cuentas.forasteros;
  const posibles = forasterosPosibles(base);
  const hayBuenos = hay('townsfolk') + hay('outsider');
  if (posibles === 'libre') return hayBuenos === buenos ? [] : [noSon('Aldeanos y forasteros', hayBuenos, `${buenos} entre los dos`)];
  const forasteros = posibles.includes(hay('outsider')) ? [] : [noSon('Forasteros', hay('outsider'), enumerar(posibles))];
  const aldeanos = hayBuenos === buenos ? [] : [noSon('Aldeanos', hay('townsfolk'), enumerar(posibles.map((f) => buenos - f).reverse()))];
  return [...forasteros, ...aldeanos];
}

/**
 * Las reglas de la bolsa: cuántos de cada tipo tocan con los personajes que la
 * cambian y qué no cuadra. No sabe de ningún personaje: cada uno trae su PoderBolsa.
 */
export class ReglasBolsa {
  constructor(private readonly poderDe: PoderDe) {}

  /** Si un personaje no va en la bolsa (el Borracho, la Marioneta). */
  noVa(personajeId: string): boolean {
    return !!this.poderDe(personajeId)?.noVa;
  }

  /** Si hay reparto para esos jugadores (con menos de 5, no). */
  hayReparto(distribucion: Distribucion): boolean {
    return !!this.conPoderes(distribucion, []);
  }

  /**
   * Lo que toca de cada tipo con los personajes presentes (en la bolsa, en juego o
   * NPCs): sin esbirros si alguno lo pide, y los forasteros de los que los cambian
   * sin dejar elegir (una sola opción) ya puestos, con los aldeanos compensando.
   * Los que dejan elegir no lo cambian. Sin reparto (menos de 5), el mismo.
   */
  ajustar(distribucion: Distribucion, presentes: readonly string[]): Distribucion {
    const base = this.conPoderes(distribucion, presentes);
    if (!base) return distribucion;
    const { aldeanos, forasteros, esbirros } = base.cuentas;
    const fijos = base.poderes.flatMap(({ forasteros: o }) => (Array.isArray(o) && o.length === 1 ? o : []));
    // Sin pasarse: ni forasteros por debajo de 0 ni aldeanos por debajo de 0
    const ajuste = Math.max(-forasteros, Math.min(aldeanos, fijos.reduce((a, b) => a + b, 0)));
    return { ...distribucion, aldeanos: aldeanos - ajuste, forasteros: forasteros + ajuste, esbirros };
  }

  /**
   * Lo que no cuadra del reparto, en frases cortas («Forasteros: 2; deberían ser
   * 0 o 1»); vacío si cuadra. `cuentas`: cuántos hay de cada tipo (townsfolk,
   * outsider, minion, demon); `presentes`: los personajes en juego (o en la
   * bolsa) y los NPCs, por sus poderes sobre la bolsa. Sin reparto (menos de 5
   * jugadores), nada.
   */
  problemas(cuentas: Record<string, number>, distribucion: Distribucion, presentes: readonly string[]): string[] {
    const base = this.conPoderes(distribucion, presentes);
    const hay: Hay = (tipo) => cuentas[tipo] ?? 0;
    return base ? [...problemasDeMalos(base, hay), ...problemasDeBuenos(base, hay)] : [];
  }

  /**
   * Qué no cuadra del reparto en juego que delate a alguien que no es lo que cree:
   * los forasteros (el Borracho cree ser un aldeano) y los esbirros (la Marioneta
   * cree ser buena). Sin reparto, nada.
   */
  descuadres(cuentas: Record<string, number>, distribucion: Distribucion, presentes: readonly string[]): { forasteros: boolean; esbirros: boolean } {
    const base = this.conPoderes(distribucion, presentes);
    if (!base) return { forasteros: false, esbirros: false };
    const posibles = forasterosPosibles(base);
    const forasteros = posibles !== 'libre' && !posibles.includes(cuentas.outsider ?? 0);
    return { forasteros, esbirros: (cuentas.minion ?? 0) < base.cuentas.esbirros };
  }

  /** El reparto con los poderes de los presentes (ver ConPoderes). Sin reparto (menos de 5), null. */
  private conPoderes(distribucion: Distribucion, presentes: readonly string[]): ConPoderes | null {
    const { jugadores, aldeanos, forasteros, esbirros, demonios } = distribucion;
    if (aldeanos === null || forasteros === null || esbirros === null || demonios === null) return null;
    const poderes = [...new Set(presentes)].flatMap((id) => this.poderCon(id, jugadores));
    const sinEsbirros = poderes.some((p) => p.esbirros === 'ninguno');
    const cuentas = { aldeanos: aldeanos + (sinEsbirros ? esbirros : 0), forasteros, esbirros: sinEsbirros ? 0 : esbirros, demonios };
    return { cuentas, poderes };
  }

  /** El poder de un personaje con tantos jugadores (en teensy, con lo que cambie), si lo tiene. */
  private poderCon(personajeId: string, jugadores: number): PoderBolsa[] {
    const poder = this.poderDe(personajeId);
    if (!poder) return [];
    return [esTeensy(jugadores) && poder.teensy ? { ...poder, ...poder.teensy } : poder];
  }
}
