import type { SalaDeJuego } from '../../SalaDeJuego';
import { vivo } from '../plazaDeJuego';
import { muertosSentados } from '../dia/reglasDia';
import type { AccionJugador, ContextoEtapa, Etapa } from './Etapa';
import { FinDelDia } from './FinDelDia';
import { TurnosNominacion, type Peticion } from './TurnosNominacion';

/** Lo que dura la puesta en común (ms). */
const PUESTA_EN_COMUN_MS = 60_000;
/** Lo que pasa entre el gong y el fin de los privados (ms): para despedirse. */
export const TRAS_GONG_MS = 3_000;
/** Lo que se espera al amanecer antes de los privados (ms): a que acabe su animación en la plaza (CiudadPlaza, unos 7 s). */
export const ESPERA_AMANECER_MS = 7_500;
/** Lo que dan los privados por cada jugador vivo (ms). */
const PRIVADOS_POR_VIVO_MS = 30_000;

/** Lo que duran los privados (ms): medio minuto por cada jugador vivo. */
export const duracionPrivados = ({ partida }: SalaDeJuego): number => partida.plaza().filter(vivo).length * PRIVADOS_POR_VIVO_MS;

/**
 * Una etapa que dura un rato con el reloj de la plaza y luego pasa a la siguiente
 * (o antes, si quien lo añadió termina el reloj). Puede esperar antes de empezar.
 */
abstract class EtapaConReloj implements Etapa {
  abstract readonly id: 'privados' | 'puestaEnComun';
  /** Lo programado: la espera antes de empezar o el fin del reloj. */
  private cancelar: (() => void) | null = null;
  /** El reloj está puesto (y aún no ha acabado). */
  private conReloj = false;

  protected abstract duracion(ctx: ContextoEtapa): number;
  protected abstract mensaje: string;
  protected abstract preparar(ctx: ContextoEtapa): Promise<void>;
  protected abstract siguiente(): Etapa;
  /** Lo que se espera antes de empezar (ms). */
  protected espera(): number {
    return 0;
  }

  async alEntrar(ctx: ContextoEtapa): Promise<void> {
    const espera = this.espera();
    if (espera > 0) this.cancelar = ctx.temporizador.programar(espera, () => void this.empezar(ctx));
    else await this.empezar(ctx);
  }

  private async empezar(ctx: ContextoEtapa): Promise<void> {
    await this.preparar(ctx);
    const ms = this.duracion(ctx);
    await ctx.plaza.ponerReloj(Math.round(ms / 1000), this.mensaje);
    this.conReloj = true;
    this.cancelar = ctx.temporizador.programar(ms, () => void this.acabar(ctx));
  }

  private async acabar(ctx: ContextoEtapa): Promise<void> {
    this.conReloj = false;
    await ctx.pasarA(this.siguiente());
  }

  async terminarReloj(ctx: ContextoEtapa): Promise<string | null> {
    if (!this.conReloj) return 'Ahora no hay ningún reloj que terminar.';
    this.cancelar?.();
    this.cancelar = null;
    const r = await ctx.plaza.terminarReloj();
    if (!r.ok) return r.error;
    await this.acabar(ctx);
    return null;
  }

  alSalir(): void {
    this.cancelar?.();
    this.cancelar = null;
    this.conReloj = false;
  }
}

/** Los privados: medio minuto por cada jugador vivo para conversar en privado. */
export class Privados extends EtapaConReloj {
  readonly id = 'privados' as const;
  protected mensaje = 'Privados';

  protected duracion(ctx: ContextoEtapa): number {
    return duracionPrivados(ctx.juego);
  }

  // Vienen del amanecer: que acabe de verse antes de que empiece el reloj
  protected espera(): number {
    return ESPERA_AMANECER_MS;
  }

  protected async preparar(ctx: ContextoEtapa): Promise<void> {
    // Un día nuevo: solo están listos los muertos (no nominan) y la palabra es de todos
    const { narrador } = ctx.juego;
    narrador.actualizar({ listos: muertosSentados(ctx.juego), turno: null });
    await ctx.plaza.darPalabra(null);
    await ctx.plaza.privados(true);
  }

  protected siguiente(): Etapa {
    return new PuestaEnComun();
  }
}

/**
 * La puesta en común: suena el gong y, un momento después (para despedirse), se
 * terminan los privados; todos hablan en la plaza un minuto.
 */
export class PuestaEnComun extends EtapaConReloj {
  readonly id = 'puestaEnComun' as const;
  protected mensaje = 'Puesta en común';
  private cancelarCierre: (() => void) | null = null;

  protected duracion(): number {
    return PUESTA_EN_COMUN_MS;
  }

  protected async preparar(ctx: ContextoEtapa): Promise<void> {
    await ctx.plaza.sonarGong();
    this.cancelarCierre = ctx.temporizador.programar(TRAS_GONG_MS, () => {
      this.cancelarCierre = null;
      void ctx.plaza.privados(false);
    });
  }

  // Si se pasa antes a las nominaciones, ya cierran ellas los privados
  alSalir(): void {
    super.alSalir();
    this.cancelarCierre?.();
    this.cancelarCierre = null;
  }

  protected siguiente(): Etapa {
    return new Nominaciones();
  }
}

/**
 * Las nominaciones: cada jugador vivo nomina a quien quiera (una vez al día; a cada
 * uno se le nomina una vez). Al nominar, solo habla quien nomina, que pasa la palabra
 * con «Defensa»; luego solo el nominado, que pasa a la votación con «Voto». Al acabar
 * la votación se marca (si llega a los votos y supera la marca) o se desmarca (si
 * empata). Cuando todos están listos («Listo»; quien ha nominado y los muertos ya lo están), se
 * ejecuta al marcado (si lo hay) y se va a la noche.
 */
export class Nominaciones implements Etapa {
  readonly id = 'nominaciones' as const;
  private readonly fin = new FinDelDia();
  private readonly turnos = new TurnosNominacion(this.fin);

  alSalir(): void {
    this.fin.cancelar();
  }

  async alEntrar(ctx: ContextoEtapa): Promise<void> {
    await ctx.plaza.privados(false);
  }

  async alPedir(ctx: ContextoEtapa, jugador: string, accion: AccionJugador, datos: unknown): Promise<string | null> {
    if (this.fin.terminando) return 'El día ya ha terminado.';
    const narrador = ctx.juego.narrador.actual();
    const yo = ctx.juego.sala.participantes.buscar(jugador);
    const miJugador = ctx.juego.partida.jugadorDe(jugador);
    if (!narrador || !yo || !miJugador) return 'No estás sentado.';
    return this.atender(accion, { ctx, jugador, yo, miJugador, narrador, datos });
  }

  private atender(accion: AccionJugador, peticion: Peticion): Promise<string | null> {
    if (accion === 'nominar') return this.turnos.nominar(peticion);
    if (accion === 'defensa') return this.turnos.defensa(peticion);
    if (accion === 'voto') return this.turnos.voto(peticion);
    return accion === 'listo' ? this.listo(peticion) : this.seguirNominando(peticion);
  }

  private async listo({ ctx, jugador, narrador }: Peticion): Promise<string | null> {
    if (!narrador.listos.includes(jugador)) ctx.juego.narrador.actualizar({ listos: [...narrador.listos, jugador] });
    await this.fin.quizaAnochece(ctx);
    return null;
  }

  /** Seguir nominando: quien ha nominado hoy y los muertos están listos siempre. */
  private async seguirNominando({ ctx, jugador, miJugador, narrador }: Peticion): Promise<string | null> {
    const { partida } = ctx.juego;
    if (miJugador.muerto) return 'Los muertos no nominan: estás listo.';
    const haNominado = partida.cronista.votaciones().some((v) => v.dia === partida.fases.actual().numero && v.nominaAsiento === miJugador.id);
    if (haNominado) return 'Ya has nominado hoy: estás listo.';
    ctx.juego.narrador.actualizar({ listos: narrador.listos.filter((id) => id !== jugador) });
    return null;
  }

  async alCambiar(ctx: ContextoEtapa): Promise<void> {
    if (!this.fin.terminando) await this.turnos.alCambiar(ctx);
  }
}
