import { numero, RecibeInformacion, segunRegistros, type ContextoNoche } from '../partida/habilidades/HabilidadNocturna';
import type { Registro } from '../partida/despertar';
import type { Jugador } from '../partida/Jugador';
import type { DefinicionPersonaje } from './DefinicionPersonaje';

/**
 * Cómo puede registrar un jugador para el Relojero (ver Percepcion): el demonio,
 * un esbirro o ninguno, lo de verdad primero; nada, si es seguro.
 */
function comoRegistra(ctx: ContextoNoche, jugador: Jugador): Registro[] {
  const percepcion = ctx.percepcion(jugador);
  const [demonio, esbirro] = [percepcion.esDemonio(), percepcion.esEsbirro()];
  if (demonio.length === 1 && esbirro.length === 1) return [];
  const ninguno: Registro = demonio.length > 1 && esbirro.length > 1 ? 'niDemonioNiEsbirro' : demonio.length > 1 ? 'noDemonio' : 'noEsbirro';
  const como = demonio.flatMap((d) => esbirro.flatMap((e): Registro[] => (d && e ? [] : [d ? 'demonio' : e ? 'esbirro' : ninguno])));
  return [...new Set(como)];
}

/**
 * El Relojero: cuántos pasos hay del demonio a su esbirro más cercano (los asientos
 * libres cuentan). Quien puede registrar como demonio o esbirro, lo decide el narrador.
 */
class Relojero extends RecibeInformacion {
  constructor() {
    super('clockmaker');
  }

  /** Como mucho, media plaza. */
  maximoNumero(ctx: ContextoNoche): number {
    return Math.floor(ctx.plaza().length / 2);
  }

  /** Nunca 0: el demonio y su esbirro no comparten asiento (tampoco borracho o envenenado). */
  minimoNumero(): number {
    return 1;
  }

  /** Sin demonio o sin esbirro (el Espía que no registra como esbirro) no sale distancia: el 0 no se da, salvo que no quede otra. */
  protected informacion(ctx: ContextoNoche) {
    const todas = segunRegistros(ctx, ctx.plaza(), (a) => comoRegistra(ctx, a), (registro) => numero(this.distancia(ctx, registro)));
    const conDistancia = todas.filter((o) => o.envio.ficha !== 'cero');
    return { opciones: conDistancia.length ? conDistancia : todas };
  }

  /** Los pasos del demonio a su esbirro más cercano, registrando cada uno como diga `registro` (null: como es); 0 si falta alguno. */
  private distancia(ctx: ContextoNoche, registro: (a: Jugador) => Registro | null): number {
    const plaza = ctx.plaza();
    const deVerdad = (a: Jugador, como: 'demonio' | 'esbirro') => (como === 'demonio' ? ctx.percepcion(a).esDemonio() : ctx.percepcion(a).esEsbirro())[0];
    const es = (a: Jugador, como: 'demonio' | 'esbirro') => (registro(a) ? registro(a) === como : deVerdad(a, como));
    const posiciones = (como: 'demonio' | 'esbirro') => plaza.flatMap((a, i) => (es(a, como) ? [i] : []));
    const pasos = (d: number, e: number) => Math.min(Math.abs(d - e), plaza.length - Math.abs(d - e));
    const distancias = posiciones('demonio').flatMap((d) => posiciones('esbirro').map((e) => pasos(d, e)));
    return distancias.length ? Math.min(...distancias) : 0;
  }
}
const deNoche = new Relojero();

export const relojero: DefinicionPersonaje = { deNoche };
