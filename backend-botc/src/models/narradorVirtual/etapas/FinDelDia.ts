import { abrirPatosos, cerrarPatosos } from '../../personajes/patoso';
import type { SalaDeJuego } from '../../SalaDeJuego';
import { jugadoresSentados, muertosSentados } from '../dia/reglasDia';
import { comprobarFinal, type Ganador } from '../final/comprobarFinal';
import { duracionFrase, FRASES, PAUSA_MS } from '../frases';
import { nombreDeAsiento } from '../plazaDeJuego';
import type { ContextoEtapa } from './Etapa';
import { Noche } from './Noche';
import { Revelando } from './Revelando';

/** Sin turno ni nominación abierta, y todos los sentados listos (quien ha nominado y los muertos ya lo están). */
function todosListos(juego: SalaDeJuego): boolean {
  const narrador = juego.narrador.actual();
  if (!narrador || narrador.turno !== null || juego.partida.nominaciones.nominacion()) return false;
  const muertos = muertosSentados(juego);
  return jugadoresSentados(juego).every((id) => narrador.listos.includes(id) || muertos.includes(id));
}

/** Cómo se acaba el día del narrador virtual: se ejecuta al marcado (si lo hay) y se va a la noche, o se revela el grimorio. */
export class FinDelDia {
  /** Ya se acaba el día (está diciendo cómo): no se atiende nada más. */
  terminando = false;
  private cancelarEspera: (() => void) | null = null;

  /** Al salir de la etapa: lo que estuviera esperando, ya no sigue. */
  cancelar(): void {
    this.cancelarEspera?.();
    this.cancelarEspera = null;
  }

  /** Todos listos y sin nominación: se ejecuta al marcado (si lo hay) y a la noche. Sin ejecución, con el Alcalde y tres vivos, se acaba. */
  async quizaAnochece(ctx: ContextoEtapa): Promise<void> {
    if (this.terminando || !todosListos(ctx.juego)) return;
    const { partida } = ctx.juego;
    const marcado = partida.plaza().find((a) => a.id === partida.grimorio.marca.calavera()?.jugadorId);
    if (!marcado) return this.terminarDia(ctx, FRASES.nadieEjecutado(), await comprobarFinal(ctx, { sinEjecucion: true }));
    const quien = nombreDeAsiento(ctx.juego, marcado.id);
    if ((await ctx.plaza.ejecutar(marcado.id)).ok) await this.trasEjecutar(ctx, marcado.id, FRASES.ejecutado(quien));
  }

  /**
   * Tras una ejecución (`frase`: cómo se cuenta): si se acaba la partida (también por
   * el Santo), se revela; si no, a la noche. El ejecutado puede declararse Patoso hasta el amanecer.
   */
  async trasEjecutar(ctx: ContextoEtapa, ejecutado: string, frase: string): Promise<void> {
    abrirPatosos(ctx.juego, [ejecutado], 'amanecer');
    await this.terminarDia(ctx, frase, await comprobarFinal(ctx, { ejecutado }));
  }

  /**
   * Se acaba el día, dicho en dos partes con una pausa («Pepe es ejecutada y muere…»,
   * «Y nos vamos a la noche» o «Y revelamos el grimorio»). Hasta que no acaba de
   * decirlo no se va a la noche ni se revela; mientras, no se atiende a nadie. Los
   * muertos de anoche ya no pueden declararse Patoso (si el de verdad no ha elegido,
   * elige ahora y eso puede acabar la partida).
   */
  private async terminarDia(ctx: ContextoEtapa, frase: string, ganador: Ganador | null): Promise<void> {
    this.terminando = true;
    await this.decir(ctx, frase, PAUSA_MS);
    const porElPatoso = ganador ? null : await cerrarPatosos(ctx, 'anochecer');
    if (porElPatoso) return ctx.pasarA(new Revelando(porElPatoso));
    await this.decir(ctx, FRASES.trasEjecucion(!!ganador));
    if (ganador) return ctx.pasarA(new Revelando(ganador, true));
    if (ctx.juego.partida.fases.actual().momento !== 'noche') await ctx.plaza.irANoche();
    await ctx.pasarA(new Noche());
  }

  /** Lo dice y espera a que acabe de decirlo (y la pausa, si la hay). */
  private async decir(ctx: ContextoEtapa, frase: string, pausa = 0): Promise<void> {
    ctx.decir(frase);
    await this.esperar(ctx, duracionFrase(frase) + pausa);
  }

  /** Espera con el reloj de la plaza (si se sale de la etapa antes, no sigue). */
  private esperar(ctx: ContextoEtapa, ms: number): Promise<void> {
    return new Promise((seguir) => {
      this.cancelarEspera = ctx.temporizador.programar(ms, () => {
        this.cancelarEspera = null;
        seguir();
      });
    });
  }
}
