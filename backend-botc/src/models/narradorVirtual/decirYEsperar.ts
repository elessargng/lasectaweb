import type { ContextoEtapa } from './etapas/Etapa';
import { duracionFrase, PAUSA_MS } from './frases';

/** El narrador dice una frase y espera lo que tarda en decirse (y una pausa) antes de seguir. */
export async function decirYEsperar(ctx: ContextoEtapa, frase: string): Promise<void> {
  ctx.decir(frase);
  await new Promise<void>((seguir) => ctx.temporizador.programar(duracionFrase(frase) + PAUSA_MS, seguir));
}
