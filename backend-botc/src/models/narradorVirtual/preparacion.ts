import { GUION_DE_LA_SALA } from './narradores';
import { ElectorDeBolsa, type BolsaElegida, type FueraDeLaBolsa } from './bolsa/ElectorDeBolsa';
import type { PiezasDeBolsa } from './bolsa/HuecosDeBolsa';
import type { Decision } from './estrategias/EstrategiaNarrador';
import type { SalaDeJuego } from '../SalaDeJuego';
import type { Azar, Narrador } from './puertos';

export type { BolsaElegida, FueraDeLaBolsa } from './bolsa/ElectorDeBolsa';

/** La partida que se pide preparar. */
interface Pedido {
  guion: string;
  jugadores: number;
  azar: Azar;
  /** Las bolsas de las últimas partidas, para no repetirlas. */
  recientes: readonly (readonly string[])[];
}

/** El error o, si sale bien, la bolsa y los que han salido pero no van en ella. */
type Preparada = { error: string } | { personajes: string[]; fuera: FueraDeLaBolsa[] };

/** Si el narrador no ha podido hacer algo, se deja de preparar con su error. */
async function exigir(paso: Promise<{ ok: boolean; error?: string }>): Promise<void> {
  const r = await paso;
  if (!r.ok) throw new Error(r.error);
}

/** Quita el último asiento; si está ocupado, antes mueve a quien lo ocupa a uno libre. */
async function quitarElUltimo({ partida }: SalaDeJuego, plaza: Narrador): Promise<void> {
  const asientos = partida.plaza();
  const ultimo = asientos[asientos.length - 1];
  const libre = asientos.slice(0, -1).find((a) => !a.participanteId);
  if (ultimo.participanteId && libre) await exigir(plaza.asientos({ cambio: 'mover', desde: ultimo.id, hasta: libre.id }));
  await exigir(plaza.asientos({ cambio: 'quitar' }));
}

/** Grimorio limpio, tantos asientos como jugadores, el guion pedido (el de la sala ya está cargado) y el grimorio de los jugadores. */
async function montar(juego: SalaDeJuego, plaza: Narrador, { guion, jugadores }: Pedido): Promise<void> {
  const { partida } = juego;
  await exigir(plaza.limpiarGrimorio());
  while (partida.plaza().length < jugadores) await exigir(plaza.asientos({ cambio: 'añadir' }));
  while (partida.plaza().length > jugadores) await quitarElUltimo(juego, plaza);
  if (guion !== GUION_DE_LA_SALA) await exigir(plaza.cambiarGuion(guion));
  await exigir(plaza.configurar({ grimorioJugadores: true }));
}

/** Llena la bolsa con la que ha elegido la estrategia. */
async function llenar(plaza: Narrador, bolsa: BolsaElegida | null): Promise<Preparada> {
  if (!bolsa) return { error: 'No hay reparto para tantos jugadores.' };
  await exigir(plaza.llenarBolsa(bolsa.personajes));
  return { personajes: bolsa.personajes, fuera: bolsa.fuera };
}

/**
 * Prepara la partida como lo haría un narrador al llegar: grimorio limpio, tantos
 * asientos como jugadores (sin echar a nadie: los sentados de los que sobran se
 * mueven a uno libre), el guion pedido, el grimorio de los jugadores puesto y la
 * bolsa que elige su estrategia (qué partida quiere narrar). Devuelve el error o,
 * si sale bien, la bolsa y los que han salido pero no van en ella (el Borracho: lo
 * pone el narrador la primera noche).
 */
export async function prepararPartida(juego: SalaDeJuego, plaza: Narrador, decidir: <T>(decision: Decision<T>) => Promise<T>, pedido: Pedido): Promise<Preparada> {
  const { guion, bolsa } = juego.partida;
  try {
    await montar(juego, plaza, pedido);
    const piezas = { personajes: guion.actual()?.personajes ?? [], distribucion: bolsa.reparto.distribucion(), reglas: bolsa.reglas, decidir };
    return await llenar(plaza, await elegirBolsa({ ...piezas, azar: pedido.azar, recientes: pedido.recientes }));
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No se ha podido preparar la partida.' };
  }
}

/**
 * La bolsa que elige el narrador, hueco a hueco (ver ElectorDeBolsa). Sin reparto
 * (menos de 5 jugadores), null.
 */
export async function elegirBolsa(piezas: PiezasDeBolsa): Promise<BolsaElegida | null> {
  const { aldeanos, forasteros, esbirros, demonios } = piezas.distribucion;
  if (aldeanos === null || forasteros === null || esbirros === null || demonios === null) return null;
  return new ElectorDeBolsa(piezas).elegir();
}
