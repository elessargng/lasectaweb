import type { AsientoDiario, EntradaDiario } from '../diario';
import type { RegistroVotacion } from '../tiposPartida';

/** «Bea» o, si estaba libre, «asiento 3», como lo ve el narrador en el registro. */
const nombre = (a: AsientoDiario) => a.nombre || `asiento ${a.numero}`;

type Entrada<T extends EntradaDiario['tipo']> = Extract<EntradaDiario, { tipo: T }>;

/** Una nominación recién hecha, aún sin votar. */
function nominacionDe(e: Entrada<'nominacion'>): RegistroVotacion {
  const asientos = { ...(e.asiento.id && { nominaAsiento: e.asiento.id }), ...(e.objetivo.id && { nominadoAsiento: e.objetivo.id }), ...(e.expulsion && { expulsion: true }) };
  return { hora: e.hora, dia: e.fase.numero, nomina: nombre(e.asiento), nominado: nombre(e.objetivo), ...asientos, votantes: null, votos: null };
}

const votoDe = (e: Entrada<'voto'>) => (e.valor === 1 ? nombre(e.asiento) : `${nombre(e.asiento)} (${e.valor} votos)`);

/**
 * El registro de nominaciones y votaciones de una partida, en el orden en que se
 * nominó, sacado de su diario: cada nominación con su día y, si se votó, quién votó
 * (con lo que valía su voto, si no era 1) y cuántos votos tuvo. Si se reinicia la
 * votación, los votos de antes no cuentan.
 */
export function votaciones(diario: readonly EntradaDiario[]): RegistroVotacion[] {
  const registro: RegistroVotacion[] = [];
  let votantes: string[] = [];
  for (const e of diario) votantes = leer(registro, votantes, e);
  return registro;
}

/** Apunta una entrada en el registro; devuelve quiénes llevan votado en la votación de ahora. */
function leer(registro: RegistroVotacion[], votantes: string[], e: EntradaDiario): string[] {
  if (e.tipo === 'nominacion') registro.push(nominacionDe(e));
  if (e.tipo === 'voto') votantes.push(votoDe(e));
  if (e.tipo === 'votacion' && registro.length) Object.assign(registro[registro.length - 1], { votantes, votos: e.votos });
  return e.tipo === 'nominacion' || e.tipo === 'reinicioVotacion' ? [] : votantes;
}
