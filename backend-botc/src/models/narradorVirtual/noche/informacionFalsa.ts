import { FICHAS_DESPERTAR, type EnvioDespertar } from '../../partida/despertar';
import type { PersonajeDeGuion } from '../../catalogo/PersonajeDeGuion';
import { ficha, numero, type ContextoNoche, type HabilidadNocturna } from '../../partida/habilidades/HabilidadNocturna';

/** Los números en fichas, por orden (cero, uno…). */
const FICHAS_NUMERO = FICHAS_DESPERTAR.slice(FICHAS_DESPERTAR.indexOf('cero'), FICHAS_DESPERTAR.indexOf('cinco') + 1);

/** El número de un mensaje (su ficha o, más de cinco, su texto), o null si no lo es. */
export function numeroDe(envio: EnvioDespertar): number | null {
  const enFicha = envio.ficha ? FICHAS_NUMERO.indexOf(envio.ficha) : -1;
  if (enFicha >= 0) return enFicha;
  return envio.ficha === 'personalizado' && envio.texto && /^\d+$/.test(envio.texto) ? Number(envio.texto) : null;
}

/** Lo que hace falta para inventar una información falsa. */
interface ParaMentir {
  verdadera: EnvioDespertar;
  habilidad: HabilidadNocturna;
  ctx: ContextoNoche;
  /** Los del guion: de entre ellos sale el personaje falso. */
  personajes: readonly PersonajeDeGuion[];
}

/** Los otros números que puede dar su habilidad (ninguno si no dice hasta cuál). */
function otrosNumeros(n: number, habilidad: HabilidadNocturna, ctx: ContextoNoche): EnvioDespertar[] {
  const maximo = habilidad.maximoNumero?.(ctx);
  if (maximo === undefined) return [];
  const minimo = habilidad.minimoNumero?.(ctx) ?? 0;
  const todos = Array.from({ length: Math.max(0, maximo - minimo + 1) }, (_, i) => minimo + i);
  return todos.filter((i) => i !== n).map(numero);
}

/** Si un personaje vale como falso: del tipo que enseña la habilidad (o cualquiera conocido), nunca un viajero. */
const sePuedeEnsenar = (p: PersonajeDeGuion, habilidad: HabilidadNocturna) =>
  p.tipo !== 'traveller' && (habilidad.tipoEnsenado ? p.tipo === habilidad.tipoEnsenado : p.tipo !== 'desconocido');

/**
 * Las informaciones falsas con la forma de la verdadera, para quien está droison:
 * el «Sí» por el «No» (y al revés), los otros números que puede dar su habilidad,
 * u otros personajes del tipo que enseña con los mismos jugadores. Vacío si no se
 * sabe inventar ninguna (entonces va la verdadera). Cuál se da, lo decide el narrador.
 */
export function informacionesFalsas({ verdadera, habilidad, ctx, personajes }: ParaMentir): EnvioDespertar[] {
  if (verdadera.ficha === 'si' || verdadera.ficha === 'no') return [ficha(verdadera.ficha === 'si' ? 'no' : 'si')];
  const n = numeroDe(verdadera);
  if (n !== null) return otrosNumeros(n, habilidad, ctx);
  if (verdadera.tarjeta !== 'esteJugadorEs' || verdadera.personajes.length !== 1) return [];
  const [real] = verdadera.personajes;
  return personajes.filter((p) => p.id !== real && sePuedeEnsenar(p, habilidad)).map((p) => ({ ...verdadera, personajes: [p.id] }));
}
