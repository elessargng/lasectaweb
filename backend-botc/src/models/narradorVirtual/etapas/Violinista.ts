import { esDemonio, type Ganador } from '../final/comprobarFinal';
import { FRASES } from '../frases';
import { opcionesDeAsientos } from '../grimorio';
import type { ContextoEtapa, Etapa } from './Etapa';
import { Revelando } from './Revelando';
import type { Jugador } from '../../partida/Jugador';

/** Lo que tiene el demonio para elegir en secreto (ms); si no, elige su estrategia. */
const ELIGE_EL_DEMONIO_MS = 60_000;
/** Lo que dura el señalamiento de todos (s). */
const SENALAMIENTO_SEGUNDOS = 30;

/** Gana el más señalado (ventaja: lo que le saca el demonio al bueno); si empatan, al azar. */
const ganadorSegun = (ventaja: number, azar: () => number): Ganador =>
  ventaja === 0 ? (azar() < 0.5 ? 'bueno' : 'malvado') : ventaja > 0 ? 'malvado' : 'bueno';

/** Lo que el narrador le escribe al demonio. */
export const PIDE_AL_DEMONIO = 'Sale el Violinista: elige en secreto a un jugador bueno contestando con «Jugador».';

/**
 * El Violinista (un jugador se ha ido y nadie ha ocupado su asiento): el demonio
 * elige en secreto a un jugador bueno (en un despertar; si no contesta a tiempo o
 * no está, lo elige la estrategia), luego todos señalan a uno de los dos y gana el
 * bando del más señalado (si empatan, lo decide la estrategia). Se revela el grimorio.
 */
export class Violinista implements Etapa {
  readonly id = 'violinista' as const;
  private readonly cancelar: (() => void)[] = [];
  private seguir = true;

  async alEntrar(ctx: ContextoEtapa): Promise<void> {
    ctx.decir(FRASES.violinista());
    void this.correr(ctx);
  }

  alSalir(): void {
    this.seguir = false;
    for (const c of this.cancelar.splice(0)) c();
  }

  private esperar(ctx: ContextoEtapa, ms: number): Promise<void> {
    return new Promise((listo) => this.cancelar.push(ctx.temporizador.programar(ms, listo)));
  }

  private async correr(ctx: ContextoEtapa): Promise<void> {
    const { juego } = ctx;
    const plaza = juego.partida.plaza();
    const demonio = plaza.find((a) => !a.muerto && esDemonio(juego, a)) ?? plaza.find((a) => esDemonio(juego, a));
    const buenos = plaza.filter((a) => !esDemonio(juego, a) && juego.partida.grimorio.fichas.alineamiento(a) !== 'malvado');
    if (!demonio || !buenos.length) return void ctx.pasarA(new Revelando(demonio ? 'malvado' : 'bueno'));
    const bueno = await this.elBueno(ctx, demonio.id, buenos);
    if (this.seguir) await this.senalar(ctx, demonio.id, bueno);
  }

  /** El bueno que se enfrenta al demonio: el que elige el demonio o, si no elige, el de la estrategia. */
  private async elBueno(ctx: ContextoEtapa, demonio: string, buenos: Jugador[]): Promise<string> {
    const elegido = await this.eligeElDemonio(ctx, demonio, buenos.map((a) => a.id));
    if (elegido) return elegido;
    const pregunta = 'El Violinista: el jugador bueno que se enfrenta al demonio (el demonio no ha elegido).';
    return (await ctx.decidir({ motivo: 'violinistaBueno', pregunta, opciones: opcionesDeAsientos(ctx.juego, buenos) })).id;
  }

  /** Todos señalan a uno de los dos y gana el bando del más señalado: se revela el grimorio. */
  private async senalar(ctx: ContextoEtapa, demonio: string, bueno: string): Promise<void> {
    const mensaje = '¿Quién gana? Señala a uno de los dos';
    await ctx.plaza.empezarSenalamiento({ mensaje, segundos: SENALAMIENTO_SEGUNDOS, senaladores: [], objetivos: [demonio, bueno] });
    await this.esperar(ctx, SENALAMIENTO_SEGUNDOS * 1000 + 500);
    if (!this.seguir) return;
    const senales = Object.values(ctx.juego.partida.senalamientos.senalamiento()?.senales ?? {});
    await ctx.plaza.terminarSenalamiento();
    const ventaja = senales.filter((s) => s === demonio).length - senales.filter((s) => s === bueno).length;
    await ctx.pasarA(new Revelando(ganadorSegun(ventaja, ctx.azar)));
  }

  /** El demonio elige en un despertar: el asiento de un bueno, o null si no está o no contesta a tiempo. */
  private async eligeElDemonio(ctx: ContextoEtapa, demonio: string, buenos: string[]): Promise<string | null> {
    if (!(await this.pedirle(ctx, demonio))) return null;
    const limite = Date.now() + ELIGE_EL_DEMONIO_MS;
    for (let vuelta = 0; this.seguir && Date.now() < limite && vuelta < ELIGE_EL_DEMONIO_MS / 250; vuelta++) {
      const elegido = await this.respuesta(ctx, demonio, buenos);
      if (elegido) return elegido;
      await this.esperar(ctx, 250);
    }
    return null;
  }

  /** Despierta al demonio y le pide que elija: false si no está o no se le puede despertar. */
  private async pedirle(ctx: ContextoEtapa, demonio: string): Promise<boolean> {
    if (!ctx.juego.partida.plaza().find((a) => a.id === demonio)?.participanteId) return false;
    if (!(await ctx.plaza.despertar(demonio)).ok) return false;
    await ctx.plaza.enviarDespertar(demonio, { ficha: 'personalizado', texto: PIDE_AL_DEMONIO });
    return true;
  }

  /** Lo último que ha contestado el demonio: el bueno que elige, o null (si elige a quien no lo es, se le dice). */
  private async respuesta(ctx: ContextoEtapa, demonio: string, buenos: string[]): Promise<string | null> {
    const ultimo = ctx.juego.partida.despertares.despertares().find((d) => d.jugador === demonio)?.mensajes.slice(-1)[0];
    if (!ultimo || ultimo.autor === 'narrador' || ultimo.ficha !== 'jugador') return null;
    const elegido = ultimo.jugadores.find((j) => buenos.includes(j));
    const aviso = { ficha: 'personalizado' as const, texto: 'Ese no es un jugador bueno: elige otro.' };
    await ctx.plaza.enviarDespertar(demonio, elegido ? { ficha: 'entendido' } : aviso);
    return elegido ?? null;
  }
}
