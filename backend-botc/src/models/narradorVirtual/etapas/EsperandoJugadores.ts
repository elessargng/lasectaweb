import { FRASES } from '../frases';
import type { ContextoEtapa, Etapa } from './Etapa';
import { Noche } from './Noche';

/**
 * Con la partida preparada (asientos, guion y bolsa), espera a que se llene la
 * plaza. Llena, mezcla los asientos (nadie elige al lado de quién juega), reparte
 * los personajes y empieza la primera noche.
 */
export class EsperandoJugadores implements Etapa {
  readonly id = 'esperandoJugadores' as const;

  async alCambiar(ctx: ContextoEtapa): Promise<void> {
    const jugadores = ctx.juego.partida.plaza();
    if (jugadores.length === 0 || jugadores.some((a) => !a.participanteId)) return;
    if (!(await this.empezar(ctx))) return;
    ctx.decir(FRASES.primeraNoche());
    await ctx.pasarA(new Noche());
  }

  /** Mezcla los asientos, reparte y pasa a la noche: se para en lo primero que falle. */
  private async empezar({ plaza }: ContextoEtapa): Promise<boolean> {
    return (await plaza.asientos({ cambio: 'mezclar' })).ok && (await plaza.asignarPersonajes()).ok && (await plaza.irANoche()).ok;
  }
}
