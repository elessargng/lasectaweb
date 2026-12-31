import { barajar } from '../../partida/azar';
import { identidadDe } from '../../partida/Grimorio';
import { heredadosADemonio, esDemonio, type Ganador } from '../final/comprobarFinal';
import { cronicaDe } from '../final/cronica';
import { fraseAlRevelar } from '../final/fraseAlRevelar';
import { duracionFrase, FRASES } from '../frases';
import type { ContextoEtapa, Etapa } from './Etapa';

/** Lo que espera entre ficha y ficha al revelar (ms), como poco: más si la frase es larga. */
const ENTRE_FICHAS_MS = 2500;

/** Lo apuntado para los logros, de quien sigue en juego (si no, no se podría revelar). */
function causasEnJuego({ juego }: ContextoEtapa): string[] {
  const enJuego = new Set(juego.partida.plaza().map(identidadDe));
  return [...cronicaDe(juego).causas].filter((c) => enJuego.has(c));
}

/** El orden en que se revelan los asientos: al azar, con los demonios los últimos. */
function ordenDeRevelado({ juego, azar }: ContextoEtapa): string[] {
  const jugadores = juego.partida.plaza();
  const demonios = jugadores.filter((a) => esDemonio(juego, a));
  return [...barajar(jugadores.filter((a) => !demonios.includes(a)), azar), ...barajar(demonios, azar)].map((a) => a.id);
}

/**
 * Se acaba la partida: revela el grimorio con el bando que gana, ficha a ficha en
 * un orden al azar, con los demonios los últimos, y de cada uno cuenta quién era,
 * lo que eligió y recibió cada noche y cómo murió (ver cronica), y al acabar dice
 * quién gana. Si aún no lo ha dicho (al ejecutar ya dice «…y revelamos el
 * grimorio»), dice «Revelamos el grimorio». Al entrar, nadie más puede declararse
 * Patoso, y la Mujer Escarlata que ha heredado se revela ya como el Imp (si acaba
 * antes de la noche en que lo sería).
 */
export class Revelando implements Etapa {
  readonly id = 'revelando' as const;
  private cancelar: (() => void) | null = null;
  private seguir = true;

  constructor(
    private readonly ganador: Ganador,
    private readonly yaDicho = false,
  ) {}

  async alEntrar(ctx: ContextoEtapa): Promise<void> {
    const { partida, narrador } = ctx.juego;
    if (!this.yaDicho) ctx.decir(FRASES.revelamos());
    narrador.paso('narradorVirtual:revelar', () => partida.declaraciones.cerrarTodos());
    await heredadosADemonio(ctx);
    if (!(await ctx.plaza.revelarGrimorio(this.ganador, causasEnJuego(ctx))).ok) return;
    void this.revelar(ctx, ordenDeRevelado(ctx));
  }

  alSalir(): void {
    this.seguir = false;
    this.cancelar?.();
  }

  /** Tras «Revelamos el grimorio», un respiro antes de la primera; revelado todo (y dicho lo último), quién gana. */
  private async revelar(ctx: ContextoEtapa, orden: string[]): Promise<void> {
    let espera = ENTRE_FICHAS_MS;
    for (const jugadorId of orden) {
      await this.esperar(ctx, espera);
      if (!this.seguir) return;
      espera = (await this.revelarUna(ctx, jugadorId)) ?? espera;
    }
    await this.esperar(ctx, espera);
    if (this.seguir) ctx.decir(FRASES.gana(this.ganador, ctx.azar));
  }

  private esperar(ctx: ContextoEtapa, ms: number): Promise<void> {
    return new Promise((listo) => (this.cancelar = ctx.temporizador.programar(ms, listo)));
  }

  /** Revela una ficha y cuenta lo suyo: lo que hay que esperar tras ella, o null si ya no está. */
  private async revelarUna(ctx: ContextoEtapa, jugadorId: string): Promise<number | null> {
    const jugador = ctx.juego.partida.plaza().find((a) => a.id === jugadorId);
    if (!jugador) return null;
    const frase = fraseAlRevelar(cronicaDe(ctx.juego), ctx.juego, jugador);
    await ctx.plaza.revelarFicha(jugadorId);
    ctx.decir(frase);
    return Math.max(ENTRE_FICHAS_MS, duracionFrase(frase));
  }
}
