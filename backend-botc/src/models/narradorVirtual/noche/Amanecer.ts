import { abrirPatosos, cerrarPatosos } from '../../personajes/patoso';
import { duracionPrivados, Privados } from '../etapas/Dia';
import type { ContextoEtapa } from '../etapas/Etapa';
import { Revelando } from '../etapas/Revelando';
import { comprobarFinal } from '../final/comprobarFinal';
import { FRASES } from '../frases';
import { nombreDeAsiento } from '../plazaDeJuego';
import type { EsperasDeNoche } from './EsperasDeNoche';

/**
 * Amanece: los muertos de ayer ya no pueden declararse Patoso (si el de verdad no
 * ha elegido, elige ahora), se anuncian las muertes de la noche (que pueden
 * declararse Patoso durante el día) y empiezan los privados.
 */
export class Amanecer {
  constructor(private readonly esperas: EsperasDeNoche) {}

  async amanecer(ctx: ContextoEtapa): Promise<void> {
    const porElPatoso = await cerrarPatosos(ctx, 'amanecer');
    this.esperas.seguirSiNoCancelada();
    if (porElPatoso) return ctx.pasarA(new Revelando(porElPatoso));
    const muertos = ctx.juego.partida.plaza().filter((a) => a.muertePendiente).map((a) => a.id);
    const nombres = muertos.map((id) => nombreDeAsiento(ctx.juego, id));
    if (!(await ctx.plaza.amanecer()).ok) return;
    await this.confirmarMuertes(ctx, muertos);
    await this.darLosBuenosDias(ctx, nombres);
  }

  private async confirmarMuertes(ctx: ContextoEtapa, muertos: string[]): Promise<void> {
    for (const id of muertos) await ctx.plaza.confirmarMuerte(id);
    abrirPatosos(ctx.juego, muertos, 'anochecer');
  }

  /** Los buenos días con los muertos de la noche; si con ellos se acaba la partida, se revela. */
  private async darLosBuenosDias(ctx: ContextoEtapa, nombres: string[]): Promise<void> {
    const primerDia = ctx.juego.partida.fases.actual().numero === 1;
    const buenosDias = primerDia ? FRASES.primerDia(duracionPrivados(ctx.juego) / 1000) : FRASES.buenosDias(nombres);
    const ganador = await comprobarFinal(ctx);
    ctx.decir(ganador ? `${FRASES.buenosDias(nombres)} ${FRASES.revelamos()}` : buenosDias);
    await ctx.pasarA(ganador ? new Revelando(ganador, true) : new Privados());
  }
}
