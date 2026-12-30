import { PODERES_BOLSA } from '../../personajes';
import type { Sala } from '../../sala/Sala';
import type { Bolsa } from '../Bolsa';
import { identidadDe } from '../Grimorio';
import type { Jugador } from '../Jugador';
import type { Nominaciones } from '../Nominaciones';
import type { Partida } from '../Partida';
import { NPC_POPE } from '../personajesEspeciales';
import type { Senalamientos } from '../Senalamientos';
import type { EntornoPartida } from '../tiposPartida';

type EntornoNominaciones = ConstructorParameters<typeof Nominaciones>[0];
type EntornoBolsa = ConstructorParameters<typeof Bolsa>[0];

/** Lo que las nominaciones, la bolsa y los señalamientos necesitan del resto de la partida. */
export class MontajeDeDia {
  constructor(
    private readonly p: Partida,
    private readonly sala: Sala,
    private readonly entorno: EntornoPartida,
  ) {}

  nominaciones(): EntornoNominaciones {
    return { ...this.laPlazaAlNominar(), ...this.losVotos(), ...this.loQueSeApunta() };
  }

  bolsa(): EntornoBolsa {
    return { ...this.elGuionEnLaBolsa(), ...this.elReparto(), azar: this.entorno.azar };
  }

  senalamientos(): ConstructorParameters<typeof Senalamientos>[0] {
    return {
      plaza: () => this.p.plaza(),
      fase: () => this.p.fases.actual(),
      jugadorDe: (id) => this.p.jugadorDe(id),
      veGrimorio: (id) => this.p.acceso.de(id) === 'concedido',
      despertar: (jugadorId) => void this.p.despertares.despertar(jugadorId),
    };
  }

  private llevaViajero(jugador: Jugador): boolean {
    const id = identidadDe(jugador);
    return !!id && this.p.guion.esViajero(id);
  }

  private laPlazaAlNominar() {
    return {
      plaza: () => this.p.plaza(),
      buscar: (id) => this.sala.participantes.buscar(id),
      bajarManos: () => this.sala.participantes.manos.bajarTodas(),
      llevaViajero: (jugador) => this.llevaViajero(jugador),
      segundosPorFicha: () => this.p.configuracion.actual().segundosPorFicha,
    } satisfies Partial<EntornoNominaciones>;
  }

  private losVotos() {
    return {
      sinVoto: (id) => this.p.manos.sinVoto(id),
      cambiarVoto: (jugadorId, gastado) => this.p.grimorio.vidas.cambiarVoto(jugadorId, gastado),
      votaSinGastar: (jugador) => this.p.reglas.voto.votaSinGastar(jugador),
      mayoria: (vivos) => this.p.reglas.voto.mayoria(vivos),
      valorDelVoto: (jugador, ocupante) => this.p.reglas.voto.valorDelVoto(jugador, ocupante.dosManos),
      secreta: () => this.p.reglas.voto.votacionSecreta(),
    } satisfies Partial<EntornoNominaciones>;
  }

  private loQueSeApunta() {
    return {
      diario: this.p.cronista.diario(),
      alExpulsar: (jugadorId) => this.p.grimorio.vidas.cambiarVida(jugadorId, true, 'expulsion'),
      sola: (uso, hacer) => this.p.historia.hacer('sistema', uso, hacer),
      alCambiarSola: () => this.p.alCambiarSola(),
    } satisfies Partial<EntornoNominaciones>;
  }

  private elGuionEnLaBolsa() {
    return {
      plaza: () => this.p.plaza(),
      esViajero: (id) => this.p.guion.esViajero(id),
      personaje: (id) => this.p.guion.personaje(id),
      personajes: () => this.p.guion.actual()?.personajes ?? [],
      npcs: () => this.p.npcs.npcs(),
    } satisfies Partial<EntornoBolsa>;
  }

  private elReparto() {
    return {
      poderDe: (id) => PODERES_BOLSA.get(id),
      popeEnJuego: () => this.p.npcs.activo(NPC_POPE),
      reglas: (jugadores, personajes) => this.p.reglas.repartir(jugadores, personajes),
      darPersonaje: (jugadorId, personaje) => this.p.grimorio.fichas.repartir(jugadorId, personaje),
    } satisfies Partial<EntornoBolsa>;
  }
}
