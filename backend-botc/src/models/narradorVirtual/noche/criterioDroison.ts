import type { EnvioDespertar } from '../../partida/despertar';
import type { SalaDeJuego } from '../../SalaDeJuego';
import type { Opcion, RasgoOpcion } from '../estrategias/EstrategiaNarrador';
import { describirEnvio } from '../grimorio';
import { tipoReal, vivo } from '../plazaDeJuego';
import { informacionDada, mismoEnvio } from '../../partida/proyecciones/historiaAsientos';
import { numeroDe } from './informacionFalsa';
import type { Jugador } from '../../partida/Jugador';

/**
 * Cómo da la información un narrador a un rol de información envenenado o
 * borracho. Puede mentir, y la costumbre es que la mentira sea creíble, sirva al
 * mal y no deje la partida sin solución:
 * - si la verdad no le cuesta nada al mal (un 0, un «No»…), decirla a menudo
 *   esconde el veneno;
 * - si la verdad destapa a un malvado, casi nunca;
 * - según cómo vaya la partida: si va ganando el mal, algo más de verdad (que el
 *   bien no se hunda);
 * - coherente con lo que ya se le dijo (lo apuntado en el diario, ver «informacion»):
 *   a lo mismo, lo mismo;
 * - de las mentiras, las creíbles (un número a un paso de la verdad), las que
 *   confirman el farol de un malvado y las que inculpan a un bueno.
 */

/** Lo último que se le dio estando droison a ese asiento con ese personaje (del diario), o null. */
const anterior = ({ partida }: SalaDeJuego, asiento: string, personaje: string) => informacionDada(partida.registro.hechos(), asiento, personaje);

const tipoMalvado = ({ partida }: SalaDeJuego, personaje: string) => ['minion', 'demon'].includes(partida.guion.personaje(personaje)?.tipo ?? '');

/** Si una información señala al mal: un número mayor que cero, un «Sí», o enseña a un esbirro o un demonio. */
export function destapaAlMal(juego: SalaDeJuego, envio: EnvioDespertar): boolean {
  const n = numeroDe(envio);
  if (n !== null) return n > 0;
  if (envio.ficha === 'si' || envio.ficha === 'no') return envio.ficha === 'si';
  return envio.personajes.some((p) => tipoMalvado(juego, p));
}

/** Cómo va el mal: los malvados vivos sobre los vivos, menos los del principio (positivo: va ganando). */
export function ventajaDelMal(juego: SalaDeJuego): number {
  const { partida } = juego;
  const jugadores = partida.plaza().filter((a) => tipoReal(juego, a) !== 'traveller');
  const malvado = (a: (typeof jugadores)[number]) => partida.grimorio.fichas.alineamiento(a) === 'malvado';
  const vivos = jugadores.filter(vivo);
  if (!vivos.length || !jugadores.length) return 0;
  return vivos.filter(malvado).length / vivos.length - jugadores.filter(malvado).length / jugadores.length;
}

const entre = (min: number, max: number, x: number) => Math.min(max, Math.max(min, x));

/** La probabilidad de decirle la verdad a quien está droison. */
export function probabilidadVerdad(juego: SalaDeJuego, asiento: string, personaje: string, verdadera: EnvioDespertar): number {
  // A lo mismo que otra noche, lo mismo: si entonces fue la verdad, otra vez; si fue mentira, otra vez mentira
  const antes = anterior(juego, asiento, personaje);
  if (antes && mismoEnvio(antes.verdadera, verdadera)) return mismoEnvio(antes.dada, verdadera) ? 0.95 : 0.05;
  const ventaja = ventajaDelMal(juego);
  return destapaAlMal(juego, verdadera) ? entre(0.05, 0.4, 0.05 + Math.max(0, ventaja) * 2) : entre(0.3, 0.7, 0.5 + ventaja);
}

/** A quién se le da la información, por qué personaje y cuál sería la de verdad. */
export interface Informado {
  asiento: string;
  personaje: string;
  verdadera: EnvioDespertar;
}

type Criterio = (juego: SalaDeJuego, informado: Informado, falsa: EnvioDespertar) => boolean;

/** La misma mentira que otra noche, a lo mismo. */
const repiteMentira: Criterio = (juego, { asiento, personaje, verdadera }, falsa) => {
  const antes = anterior(juego, asiento, personaje);
  return !!antes && mismoEnvio(antes.verdadera, verdadera) && mismoEnvio(antes.dada, falsa);
};

/** Un número a un paso de la verdad. */
const aUnPaso: Criterio = (_juego, { verdadera }, falsa) => {
  const [n, m] = [numeroDe(verdadera), numeroDe(falsa)];
  return n !== null && m !== null && Math.abs(m - n) === 1;
};

/** Los jugadores que enseña una información. */
const ensenados = ({ partida }: SalaDeJuego, falsa: EnvioDespertar) => falsa.jugadores.flatMap((id) => partida.plaza().find((a) => a.id === id) ?? []);

/** Enseña a un malvado como el farol que está usando. */
const confirmaFarol: Criterio = (juego, _informado, falsa) => {
  const { partida } = juego;
  const [ensenado] = falsa.personajes;
  return !!ensenado && ensenados(juego, falsa).some((a) => partida.grimorio.fichas.alineamiento(a) === 'malvado' && partida.faroles.enUso(a) === ensenado);
};

/** Enseña a un bueno como un personaje malvado. */
const inculpaABueno: Criterio = (juego, _informado, falsa) => {
  const [ensenado] = falsa.personajes;
  const bueno = (a: Jugador) => juego.partida.grimorio.fichas.alineamiento(a) !== 'malvado';
  return !!ensenado && tipoMalvado(juego, ensenado) && ensenados(juego, falsa).some(bueno);
};

/** Lo que hace creíble o útil una mentira: su rasgo y por cuánto multiplica su peso al azar. */
const CRITERIOS: { rasgo: RasgoOpcion; peso: number; vale: Criterio }[] = [
  { rasgo: 'verosimil', peso: 20, vale: repiteMentira },
  { rasgo: 'verosimil', peso: 3, vale: aUnPaso },
  { rasgo: 'confirmaFarol', peso: 6, vale: confirmaFarol },
  { rasgo: 'inculpaABueno', peso: 2, vale: inculpaABueno },
];

/** Las informaciones falsas como opciones, con sus rasgos y lo que pesan al azar. */
export function opcionesFalsas(juego: SalaDeJuego, informado: Informado, falsas: EnvioDespertar[]): Opcion<EnvioDespertar>[] {
  return falsas.map((f, i) => {
    const cumple = CRITERIOS.filter((c) => c.vale(juego, informado, f));
    const rasgos = [...new Set(cumple.map((c) => c.rasgo))];
    const peso = cumple.reduce((p, c) => p * c.peso, 1);
    return { clave: `f${i + 1}`, descripcion: describirEnvio(juego, f), valor: f, peso, ...(rasgos.length ? { rasgos } : {}) };
  });
}
