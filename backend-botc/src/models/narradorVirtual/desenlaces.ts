import type { DesenlaceDespertar } from '../partida/despertar';
import type { SalaDeJuego } from '../SalaDeJuego';
import type { ContextoEtapa } from './etapas/Etapa';
import { describirAsiento } from './grimorio';

/**
 * Lo que alguien le ha hecho a un jugador puede acabar de varias maneras (ver
 * Objetivo: el Alcalde la rebota): con una, esa; con varias, la elige su
 * estrategia (la primera, la que toca sin el narrador).
 */
export async function elegirDesenlace(ctx: ContextoEtapa, pregunta: string, desenlaces: readonly DesenlaceDespertar[]): Promise<DesenlaceDespertar> {
  if (desenlaces.length === 1) return desenlaces[0];
  return ctx.decidir({ motivo: 'desenlace', pregunta, opciones: desenlaces.map((d, i) => opcionDe(ctx.juego, d, i)) });
}

/** Un desenlace como opción: quién muere (el primero, el que toca sin el narrador). */
function opcionDe(juego: SalaDeJuego, d: DesenlaceDespertar, i: number) {
  const quien = d.muere ? juego.partida.plaza().find((a) => a.id === d.muere) : undefined;
  const descripcion = quien ? `Muere ${describirAsiento(juego, quien)}.` : 'No muere nadie.';
  return { clave: `d${i + 1}`, descripcion, valor: d, ...(i === 0 ? { rasgos: ['verdad' as const] } : {}) };
}
