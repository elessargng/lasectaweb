import type { ContextoReglas } from '../../personajes/ReglaPersonaje';
import type { Sala } from '../../sala/Sala';
import type { DespertarGuiado } from '../DespertarGuiado';
import { identidadDe, type Grimorio } from '../Grimorio';
import { habilidadesDelGuion } from '../habilidades';
import type { Partida } from '../Partida';
import type { EntornoPartida } from '../tiposPartida';

type EntornoGuiado = ConstructorParameters<typeof DespertarGuiado>[0];

/** Lo que el grimorio, las reglas y el despertar guiado necesitan del resto de la partida. */
export class MontajeDeNoche {
  constructor(
    private readonly p: Partida,
    private readonly sala: Sala,
    private readonly entorno: EntornoPartida,
  ) {}

  grimorio(): ConstructorParameters<typeof Grimorio>[0] {
    return {
      jugadores: () => this.sala.plaza.jugadores(),
      personaje: (id) => this.p.guion.personaje(id),
      noche: () => this.esDeNoche(),
      anotar: (hecho) => this.p.cronista.anotar(hecho),
      asientoDiario: (jugadorId) => this.p.cronista.asiento(jugadorId),
    };
  }

  /** Lo que las reglas de los personajes pueden consultar de la partida. */
  reglas(): ContextoReglas {
    return { ...this.loQueHay(), ...this.loQueDicenLasReglas(), azar: this.entorno.azar };
  }

  guiado(): EntornoGuiado {
    return { ctx: this.p.contextoNoche(), ...this.losDespertares(), ...this.loQueHaceLaNoche() };
  }

  private esDeNoche(): boolean {
    return this.p.fases.actual().momento === 'noche';
  }

  private loQueHay() {
    return {
      plaza: () => this.p.plaza(),
      identidad: (jugador) => identidadDe(jugador),
      alineamiento: (jugador) => this.p.grimorio.fichas.alineamiento(jugador),
      personaje: (id) => this.p.guion.personaje(id),
      personajesDelGuion: () => this.p.guion.actual()?.personajes ?? [],
    } satisfies Partial<ContextoReglas>;
  }

  private loQueDicenLasReglas() {
    return {
      percepcion: (jugador) => this.p.reglas.percepcion(jugador),
      objetivo: (jugador) => this.p.reglas.objetivo(jugador),
      droison: (jugador) => this.p.reglas.droison(jugador),
    } satisfies Partial<ContextoReglas>;
  }

  private losDespertares() {
    return {
      habilidades: () => habilidadesDelGuion(this.p.guion.ids()),
      noche: () => this.esDeNoche(),
      despertar: (jugadorId) => this.p.despertares.despertar(jugadorId),
      despiertos: () => this.p.despertares.despiertos(),
      porEntender: (jugadorId) => this.p.despertares.porEntender(jugadorId),
    } satisfies Partial<EntornoGuiado>;
  }

  private loQueHaceLaNoche() {
    return {
      mandar: (jugadorId, envio, eleccion, porOtros) => this.p.mensajes.delNarrador(jugadorId, envio, { eleccion, guiado: true, porOtros }),
      ponerRecordatorio: (jugadorId, personaje, texto) => this.p.recordatoriosPorTexto.poner(jugadorId, personaje, texto),
      matarDeNoche: (jugadorId, personaje) => this.p.grimorio.vidas.cambiarVida(jugadorId, true, personaje),
      enviarGrimorio: (jugadorId) => this.p.grimorios.deLaPlaza(jugadorId),
      cambiarPersonaje: (jugadorId, personaje) => this.p.grimorio.fichas.cambiarPersonaje(jugadorId, personaje),
    } satisfies Partial<EntornoGuiado>;
  }
}
