import type { ContextoEtapa } from '../etapas/Etapa';
import { sinEntender, todosHanEntendido } from '../plazaDeJuego';
import type { EsperasDeNoche } from './EsperasDeNoche';

/** Lo que espera a que todos digan «Entendido» antes de avisar (con el gong y un mensaje) a quien falte. */
export const ESPERA_ENTENDIDO_MS = 60_000;

/** Lo que el narrador le escribe a quien no ha dicho «Entendido». */
export const RECORDAR_ENTENDIDO = 'Envía «Entendido» para saber que has visto el wake de noche.';

/** Los «Entendido» de los despertados: se esperan antes de amanecer y se le recuerdan a quien falta. */
export class EntendidosDeNoche {
  constructor(private readonly esperas: EsperasDeNoche) {}

  /** No amanece hasta que todos los despertados lo han entendido; cada minuto sin hacerlo, el gong y un mensaje. */
  async esperar(ctx: ContextoEtapa): Promise<void> {
    const { juego } = ctx;
    while (!(await this.esperas.hastaComoMucho(ctx, () => todosHanEntendido(juego), ESPERA_ENTENDIDO_MS))) {
      await this.recordar(ctx, sinEntender(juego));
    }
  }

  /** El gong, y a quien no ha dicho «Entendido» (de los `asientos`), que lo diga. */
  async recordar(ctx: ContextoEtapa, asientos: string[]): Promise<void> {
    const faltan = sinEntender(ctx.juego).filter((id) => asientos.includes(id));
    if (!faltan.length) return;
    await ctx.plaza.sonarGong();
    for (const jugadorId of faltan) {
      await ctx.plaza.enviarDespertar(jugadorId, { ficha: 'personalizado', texto: RECORDAR_ENTENDIDO });
    }
  }
}
