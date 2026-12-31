import { apuntarCausa } from './cronica';
import type { SalaDeJuego } from '../../SalaDeJuego';
import type { ContextoEtapa } from '../etapas/Etapa';
import { tipoReal } from '../plazaDeJuego';
import { ponerRecordatorio } from '../noche/requisitos';
import type { Jugador } from '../../partida/Jugador';

export type Ganador = 'bueno' | 'malvado';

/** Es un demonio: lo es de verdad o cuenta como tal (ver ReglaPersonaje.esDemonio: la Mujer Escarlata que lo ha heredado). */
export const esDemonio = ({ partida }: SalaDeJuego, jugador: Jugador): boolean => partida.reglas.esDemonio(jugador);

/**
 * Quien ha heredado el demonio pasa a serlo (ver ReglaPersonaje.pasaASerDemonio):
 * su ficha cambia (lo que fue se apunta para contarlo al revelar) y se le quitan
 * los recordatorios que dice. Por la noche, después de que su despertar le diga
 * «Tú eres el Imp» y antes de que despierte el demonio; o al revelar, si la
 * partida acaba antes.
 */
export async function heredadosADemonio(ctx: ContextoEtapa): Promise<void> {
  const { partida } = ctx.juego;
  for (const a of partida.plaza()) {
    const pasa = partida.reglas.pasaASerDemonio(a);
    if (!pasa || !a.personaje) continue;
    await ctx.plaza.cambiarPersonaje(a.id, pasa.personaje);
    for (const r of a.recordatorios.filter(pasa.quitar)) await ctx.plaza.quitarRecordatorio(a.id, r.id);
  }
}

/** Los vivos que cuentan para el final: sin muerte y sin viajeros. */
const vivos = (juego: SalaDeJuego) => juego.partida.plaza().filter((a) => !a.muerto && !a.muertePendiente && tipoReal(juego, a) !== 'traveller');

/** Lo ha acabado un personaje (el Santo, el Alcalde): se apunta su logro. */
function ganaPorPersonaje(juego: SalaDeJuego, final: { personaje: string; ganador: Ganador }): Ganador {
  apuntarCausa(juego, final.personaje);
  return final.ganador;
}

/** Sin demonio vivo, alguien lo hereda (se le pone su recordatorio): false si no hay quien. */
async function heredar(ctx: ContextoEtapa, quedan: Jugador[]): Promise<boolean> {
  const herencia = ctx.juego.partida.reglas.heredarDemonio(quedan);
  if (herencia) await ponerRecordatorio(ctx, herencia.jugador.id, herencia.personaje, herencia.texto);
  return !!herencia;
}

/** Lo del día al comprobar el final: a quién se ha ejecutado, o que se acaba sin ejecución. */
interface DelDia {
  ejecutado?: string;
  sinEjecucion?: boolean;
}

/**
 * Si la partida ha terminado tras una muerte (o al acabar el día), y quién gana:
 * - lo que diga un personaje (ver ReglaPersonaje.ganador: el Santo ejecutado, el Alcalde);
 * - sin demonio vivo, el bueno (salvo que alguien lo herede, ver
 *   ReglaPersonaje.heredarDemonio: se le pone su recordatorio y sigue);
 * - con solo dos vivos, el malvado.
 * Si no, null.
 */
export async function comprobarFinal(ctx: ContextoEtapa, { ejecutado, sinEjecucion = false }: DelDia = {}): Promise<Ganador | null> {
  const { juego } = ctx;
  const quedan = vivos(juego);
  const hayDemonio = quedan.some((a) => esDemonio(juego, a));
  const ejecutadoHoy = ejecutado ? juego.partida.plaza().find((a) => a.id === ejecutado) : undefined;
  const final = juego.partida.reglas.finalPorPersonaje({ vivos: quedan, ejecutado: ejecutadoHoy, sinEjecucion, hayDemonio });
  if (final) return ganaPorPersonaje(juego, final);
  if (!hayDemonio && !(await heredar(ctx, quedan))) return 'bueno';
  return quedan.length <= 2 ? 'malvado' : null;
}
