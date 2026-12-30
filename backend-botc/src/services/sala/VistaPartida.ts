import type { ParticipanteDto } from '../../dto/ParticipanteDto';
import type { SalaDto } from '../../dto/sala/SalaDto';
import type { Conversacion, Invitacion } from '../../models/conversaciones';
import type { Partida } from '../../models/partida/Partida';
import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import { nominacionSecreta, relojDto, revelacionDto } from './dtosDeLaPartida';
import { siHay, soloCampos } from './dtosDeLaSala';
import { FichasVistas } from './FichasVistas';
import { leerSala, type LecturaSala, type Mirada } from './lecturaSala';
import { VistaPorPapel } from './VistaPorPapel';

/** Lo que la vista necesita de fuera de la partida: las conversaciones, el vídeo y los permisos. */
export interface ContextoVista {
  conversaciones: Conversacion[];
  invitacionesDe: (participanteId: string) => Invitacion[];
  /** Hay videollamada en la sala. */
  video: boolean;
  /** Lo que puede pedir ahora un participante (ver los servicios de services/). */
  accionesDe: (participante: Participante) => string[];
}

/**
 * Lo que ve cada uno de la partida. El grimorio es secreto: según su papel
 * (narrador, jugador, visitante con o sin el grimorio) a cada participante se le
 * manda una parte. Se crea una vez por difusión (lee la sala en ese momento) y da
 * el estado de cada participante con `para`. No cambia la sala ni sabe de sockets.
 */
export class VistaPartida {
  private readonly partida: Partida;
  /** Lo que se lee igual para todos (luego cada uno ve una parte). */
  private readonly lectura: LecturaSala;
  private readonly fichas: FichasVistas;
  private readonly porPapel: VistaPorPapel;

  constructor(
    juego: SalaDeJuego,
    private readonly contexto: ContextoVista,
  ) {
    this.partida = juego.partida;
    this.lectura = leerSala(juego);
    this.fichas = new FichasVistas(juego.partida, this.lectura);
    this.porPapel = new VistaPorPapel(juego.partida, this.lectura, contexto);
  }

  /** El estado de la sala tal como lo ve este participante. */
  para(yo: Participante): SalaDto {
    const mirada = this.miradaDe(yo);
    const { porPapel } = this;
    const suyo = { ...porPapel.deHablar(mirada), ...porPapel.deLaBolsa(mirada), ...porPapel.deLaNoche(mirada) };
    return { ...this.deTodos(), ...this.deLosPersonajes(), ...this.deLaPlaza(mirada), ...this.delDia(mirada), ...suyo, yo: yo.id, acciones: this.contexto.accionesDe(yo) };
  }

  /** La votación en curso solo se esconde si es una nominación (las expulsiones, no). */
  private miradaDe(yo: Participante): Mirada {
    const narra = yo.rol === 'narrador';
    const veGrimorio = narra || (yo.rol === 'visitante' && this.partida.acceso.de(yo.id) === 'concedido');
    const ocultarVotos = this.lectura.secreta && !veGrimorio;
    return { yo, narra, veGrimorio, ocultarVotos, ocultarVotacion: ocultarVotos && !!this.lectura.nominacion?.privada };
  }

  private deTodos() {
    return {
      ...soloCampos(this.lectura, ['configuracion', 'fase', 'distribucion', 'npcs', 'narradorVirtual', 'ahora']),
      gong: this.partida.reloj.gong(),
      reloj: siHay(this.partida.reloj.reloj(), relojDto),
      video: this.contexto.video,
      fichasRetenidas: this.lectura.retenidas,
    };
  }

  /** Lo que cambian de la partida los personajes en juego. */
  private deLosPersonajes() {
    const { partida } = this;
    const { npcs } = partida;
    const vivos = { voudon: partida.manos.voudonVivo(), institutriz: partida.reglas.voto.soloVecinos() };
    return { silencio: npcs.silencio(), bootlegger: npcs.bootlegger(), rolStormcatcher: npcs.rolStormcatcher(), ...vivos };
  }

  /**
   * En una votación secreta, con una nominación abierta, las manos de los demás no
   * se ven; y con cuántos votos se puso la calavera no se sabe.
   */
  private deLaPlaza({ yo, veGrimorio, ocultarVotos, ocultarVotacion }: Mirada) {
    const { participantes, plaza, calavera, notas } = this.lectura;
    const sinMano = (p: ParticipanteDto) => (p.id === yo.id ? p : { ...p, manoLevantada: false, dosManos: false });
    return {
      participantes: ocultarVotacion ? participantes.map(sinMano) : participantes,
      plaza: veGrimorio ? plaza : plaza.map((a) => this.fichas.sinGrimorio(a, yo, ocultarVotacion)),
      calavera: calavera && ocultarVotos ? { ...calavera, votos: null } : calavera,
      notas: veGrimorio ? notas : {},
    };
  }

  /** De noche, el señalamiento solo lo ve quien señala (y quien ve el grimorio). El registro de votaciones es solo para los narradores. */
  private delDia({ yo, narra, ocultarVotacion }: Mirada) {
    const { nominacion } = this.lectura;
    return {
      nominacion: ocultarVotacion && nominacion ? nominacionSecreta(nominacion, this.partida.jugadorDe(yo.id)?.id ?? null) : nominacion,
      revelacion: siHay(this.lectura.revelacion, revelacionDto),
      senalamiento: this.partida.senalamientos.veSenalamiento(yo) ? this.lectura.senalamiento : null,
      votaciones: narra ? this.lectura.votaciones : [],
      palabra: this.partida.nominaciones.palabra(),
    };
  }
}
