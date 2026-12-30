import type { Nominacion } from '../../partida/Nominaciones';
import type { Jugador } from '../../partida/Jugador';
import type { Participante } from '../../sala/Participantes';
import { noPuedeNominar, nominadoHoy } from '../dia/reglasDia';
import type { PreguntaSiONo } from '../estrategias/EstrategiaNarrador';
import { FRASES } from '../frases';
import type { EstadoNarradorVirtual } from '../NarradorVirtual';
import { nombreDeAsiento } from '../plazaDeJuego';
import type { ContextoEtapa } from './Etapa';
import type { FinDelDia } from './FinDelDia';

/** Lo que pide un jugador sentado en las nominaciones: quién es, su jugador y cómo va el narrador. */
export interface Peticion {
  ctx: ContextoEtapa;
  /** El participante que lo pide. */
  jugador: string;
  yo: Participante;
  miJugador: Jugador;
  narrador: EstadoNarradorVirtual;
  datos: unknown;
}

const NO_TE_TOCA = 'Ahora no te toca.';

/** Quien nomina a la Virgen puede registrar como aldeano (ver Percepcion): lo decide la estrategia del narrador. */
const preguntaVirgen = (nominador: string): PreguntaSiONo => ({
  motivo: 'registraComoAldeano',
  pregunta: `${nominador} nomina a la Virgen y puede registrar como aldeano: ¿registra como tal?`,
  si: `Registra como aldeano: ${nominador} es ejecutado.`,
  no: 'No registra como aldeano: no pasa nada.',
});

/**
 * Los turnos de una nominación: al nominar, solo habla quien nomina, que pasa la
 * palabra con «Defensa»; luego solo el nominado, que pasa a la votación con «Voto».
 * Al acabar la votación se marca (si llega a los votos y supera la marca) o se
 * desmarca (si empata).
 */
export class TurnosNominacion {
  /** Los votos de la marca al empezar la votación en curso (para saber si empata), o null sin marca. */
  private marcaAlVotar: number | null = null;

  constructor(private readonly fin: FinDelDia) {}

  async nominar({ ctx, jugador, yo, miJugador, datos }: Peticion): Promise<string | null> {
    const { juego } = ctx;
    const error = noPuedeNominar(juego, yo);
    if (error) return error;
    const hasta = (datos as { jugadorId?: unknown } | null)?.jugadorId;
    if (typeof hasta !== 'string' || !juego.sala.plaza.jugador(hasta)) return 'Ese asiento ya no existe.';
    if (nominadoHoy(juego, hasta)) return `${nombreDeAsiento(juego, hasta)} ya ha sido nominado hoy.`;
    return this.nominarEnLaPlaza(ctx, { desde: miJugador.id, hasta, jugador });
  }

  /** La Virgen: quien la nomina es ejecutado al momento (y se dice quién nominó a quién). Si no, empieza la acusación. */
  private async nominarEnLaPlaza(ctx: ContextoEtapa, { desde, hasta, jugador }: { desde: string; hasta: string; jugador: string }): Promise<string | null> {
    const r = await this.pedirNominacion(ctx, desde, hasta);
    if (!r.ok) return r.error;
    const [quien, aQuien] = [nombreDeAsiento(ctx.juego, desde), nombreDeAsiento(ctx.juego, hasta)];
    if (r.valor === 'ejecutado' || r.valor === 'final') await this.fin.trasEjecutar(ctx, desde, FRASES.virgen(quien, aQuien));
    else await this.acusar(ctx, jugador, FRASES.nomina(quien, aQuien));
    return null;
  }

  /** Nomina; si quien nomina puede registrar como aldeano, lo decide la estrategia y se nomina otra vez con eso. */
  private async pedirNominacion(ctx: ContextoEtapa, desde: string, hasta: string) {
    const r = await ctx.plaza.nominar(desde, hasta);
    if (!r.ok || r.valor !== 'comoAldeano') return r;
    const comoAldeano = await ctx.siONo(preguntaVirgen(nombreDeAsiento(ctx.juego, desde)));
    return ctx.plaza.nominar(desde, hasta, comoAldeano);
  }

  /** Quien ha nominado tiene la palabra (y ya está listo). */
  private async acusar(ctx: ContextoEtapa, jugador: string, frase: string): Promise<void> {
    const { narrador } = ctx.juego;
    narrador.actualizar({ turno: 'acusacion', listos: [...new Set([...(narrador.actual()?.listos ?? []), jugador])] });
    await ctx.plaza.darPalabra(jugador);
    ctx.decir(frase);
  }

  async defensa({ ctx, miJugador, narrador }: Peticion): Promise<string | null> {
    const { juego } = ctx;
    const nominacion = juego.partida.nominaciones.nominacion();
    if (narrador.turno !== 'acusacion' || nominacion?.desde !== miJugador.id) return NO_TE_TOCA;
    const nominado = juego.partida.plaza().find((a) => a.id === nominacion.hasta)?.participanteId ?? null;
    juego.narrador.actualizar({ turno: 'defensa' });
    await ctx.plaza.darPalabra(nominado);
    ctx.decir(FRASES.defensa(nombreDeAsiento(juego, nominacion.hasta)));
    return null;
  }

  async voto({ ctx, miJugador, narrador }: Peticion): Promise<string | null> {
    const { juego } = ctx;
    const nominacion = juego.partida.nominaciones.nominacion();
    if (narrador.turno !== 'defensa' || nominacion?.hasta !== miJugador.id) return NO_TE_TOCA;
    this.marcaAlVotar = juego.partida.grimorio.marca.calavera()?.votos ?? null;
    juego.narrador.actualizar({ turno: 'votacion' });
    await ctx.plaza.darPalabra(null);
    ctx.decir(FRASES.votosNecesarios(nominacion.votosNecesarios, nombreDeAsiento(juego, nominacion.hasta), this.marcaAlVotar !== null));
    return ctx.plaza.cuentaAtras().then((r) => (r.ok ? null : r.error));
  }

  /** Al cambiar la sala: sin nominación, ya no hay turno; acabada la votación, se resuelve y quizá anochece. */
  async alCambiar(ctx: ContextoEtapa): Promise<void> {
    const narrador = ctx.juego.narrador.actual();
    const nominacion = ctx.juego.partida.nominaciones.nominacion();
    if (!narrador || narrador.turno === null) return;
    const votada = narrador.turno === 'votacion' && nominacion?.votacion?.terminada ? nominacion : null;
    if (!nominacion || votada) ctx.juego.narrador.actualizar({ turno: null });
    if (!votada) return;
    await this.trasVotar(ctx, votada);
    await this.fin.quizaAnochece(ctx);
  }

  /** Con los votos necesarios, queda marcado; si empata con la marca, nadie queda marcado; si no, se cierra la nominación. */
  private async trasVotar(ctx: ContextoEtapa, nominacion: Nominacion): Promise<void> {
    const votos = nominacion.votacion?.votos ?? 0;
    const empata = this.marcaAlVotar !== null && votos === this.marcaAlVotar;
    if (votos >= nominacion.votosNecesarios) await this.marcar(ctx, nominacion.hasta);
    else if (empata) await ctx.plaza.desmarcar();
    else await ctx.plaza.cerrarNominacion();
    this.marcaAlVotar = null;
  }

  private async marcar(ctx: ContextoEtapa, hasta: string): Promise<void> {
    const r = await ctx.plaza.marcar(hasta, true);
    if (r.ok) ctx.decir(FRASES.marcado(nombreDeAsiento(ctx.juego, hasta)));
  }
}
