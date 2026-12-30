import type { Sala } from '../sala/Sala';
import { Reglas } from '../personajes/Reglas';
import { AccesoGrimorio } from './AccesoGrimorio';
import { Bolsa } from './Bolsa';
import { Configuracion } from './Configuracion';
import { CicloDiaNoche } from './coordinacion/CicloDiaNoche';
import { Cronista } from './coordinacion/Cronista';
import { Ejecuciones } from './coordinacion/Ejecuciones';
import { FinalDeLaPartida } from './coordinacion/FinalDeLaPartida';
import { GrimoriosEnviados } from './coordinacion/GrimoriosEnviados';
import { Juicio } from './coordinacion/Juicio';
import { LilMonstaEnJuego } from './coordinacion/LilMonstaEnJuego';
import { ManosDeLaPartida } from './coordinacion/ManosDeLaPartida';
import { MemoriaPartida } from './coordinacion/MemoriaPartida';
import { MensajesAlDespertar } from './coordinacion/MensajesAlDespertar';
import { MontajeDeDia } from './coordinacion/MontajeDeDia';
import { MontajeDeNoche } from './coordinacion/MontajeDeNoche';
import { Preparativos } from './coordinacion/Preparativos';
import { RecordatoriosPorTexto } from './coordinacion/RecordatoriosPorTexto';
import { ReinicioDeLaPartida } from './coordinacion/ReinicioDeLaPartida';
import { SenalesDeLaPlaza } from './coordinacion/SenalesDeLaPlaza';
import { Declaraciones } from './Declaraciones';
import { DespertarGuiado } from './DespertarGuiado';
import { Despertares } from './Despertares';
import { Entregas } from './Entregas';
import { Faroles } from './Faroles';
import { Fases } from './Fases';
import { Grimorio } from './Grimorio';
import { Guion } from './Guion';
import type { ContextoNoche } from './habilidades/HabilidadNocturna';
import { Historia } from './Historia';
import type { Jugador } from './Jugador';
import { Nominaciones } from './Nominaciones';
import { Npcs } from './Npcs';
import { RecordatoriosNoche } from './RecordatoriosNoche';
import { Registro } from './Registro';
import { RelojSala } from './RelojSala';
import { Revelacion } from './Revelacion';
import { Senalamientos } from './Senalamientos';
import type { EntornoPartida } from './tiposPartida';

export type { InstantaneaPartida } from './coordinacion/MemoriaPartida';
export type { EntornoPartida, FinPropuesto } from './tiposPartida';

/**
 * La partida que se juega en una sala: el guion, la fase, el grimorio, las
 * nominaciones, los despertares… Sus piezas están a la vista: lo que solo toca
 * una se le pide a ella, y lo que coordina varias (anochecer, ejecutar, nominar,
 * empezar otra partida…), a quien lo lleva (ver coordinacion/). Lee la sala
 * (asientos y participantes) y se entera de lo que cambia en ella; la sala no
 * sabe nada de la partida. No comprueba permisos.
 */
export class Partida {
  /** Un asiento que se quita se lleva lo suyo; el acceso al grimorio es de los visitantes: al cambiar de papel se pierde (y se vuelve a pedir). */
  constructor(private readonly sala: Sala, private readonly entorno: EntornoPartida) {
    this.sala.plaza.alQuitar((jugador) => this.alQuitarAsiento(jugador));
    this.sala.participantes.papeles.alCambiarRol((id) => this.acceso.cambiar(id, 'ninguno'));
    this.sala.participantes.salidas.alExpulsar((id, recuerdo) => this.acceso.alExpulsar(id, recuerdo));
  }
  private readonly deNoche = new MontajeDeNoche(this, this.sala, this.entorno);
  private readonly deDia = new MontajeDeDia(this, this.sala, this.entorno);
  /** Por dónde entra todo lo que cambia la partida (ver Historia). */
  readonly historia = new Historia(this.entorno.cambioSinHecho);
  /** Todo lo que pasa en la partida, en orden (el diario, ver Registro y partida/diario). */
  readonly registro = new Registro();
  /** Quien apunta en el diario, y los asientos y la plaza tal como se apuntan. */
  readonly cronista = new Cronista(this, this.sala);
  /** El guion de la partida y sus personajes. */
  readonly guion = new Guion();
  /** Los ajustes de la partida y si se puede conversar en privado. */
  readonly configuracion = new Configuracion();
  /** La fase de la partida y la máquina del tiempo. */
  readonly fases = new Fases();
  /** Quién ha pedido ver el grimorio y a quién se le ha concedido. */
  readonly acceso = new AccesoGrimorio((id) => this.sala.participantes.recuerdoDe(id), (id) => this.sala.participantes.buscar(id)?.rol === 'visitante');
  /** Lo que se hace con los jugadores de la plaza, los apuntes del narrador y la calavera (ver Grimorio). */
  readonly grimorio = new Grimorio(this.deNoche.grimorio());
  /** Las reglas de los personajes (ver models/personajes); el final de la partida también les pregunta. */
  readonly reglas = new Reglas(this.deNoche.reglas());
  /** Las nominaciones y votaciones del día (y quién tiene la palabra). */
  readonly nominaciones = new Nominaciones(this.deDia.nominaciones());
  /** El gong y el reloj del narrador. */
  readonly reloj = new RelojSala();
  /** Los despertares de la noche. */
  readonly despertares = new Despertares(() => this.plaza(), () => this.fases.actual(), this.cronista.diario());
  /** El despertar guiado desde el orden de noche (ver DespertarGuiado). */
  readonly guiado = new DespertarGuiado(this.deNoche.guiado());
  /** Los faroles para el demonio (del narrador y de cada asiento). */
  readonly faroles = new Faroles(() => this.sala.plaza.jugadores(), this.cronista.diario(), (id) => this.guion.personaje(id));
  /** El final de la partida: qué bando ha ganado y qué fichas se han revelado. */
  readonly revelacion = new Revelacion(() => this.plaza());
  /** Los NPCs en juego y lo que traen (Bootlegger, Storm Catcher, silencio). */
  readonly npcs = new Npcs(() => this.guion.actual());
  /** Lo entregado a cada jugador y los grimorios enviados. */
  readonly entregas = new Entregas(() => this.plaza(), this.cronista.diario());
  /** La bolsa: sus fichas, sus reglas y el reparto de personajes. */
  readonly bolsa = new Bolsa(this.deDia.bolsa());
  /** El señalamiento en curso. */
  readonly senalamientos = new Senalamientos(this.deDia.senalamientos());
  /** Las declaraciones del día: quién ha disparado como Exterminador, quién puede declararse Patoso… */
  readonly declaraciones = new Declaraciones();
  /** Recordatorios del orden de noche cambiados a mano (ver SalaDto.recordatoriosNoche). */
  readonly recordatoriosNoche = new RecordatoriosNoche((id) => !!this.guion.personaje(id));
  /** Cómo está la partida en un momento, para volver a ello (lo que se deshace con la historia). */
  readonly memoria = new MemoriaPartida(this);
  /** Anochecer y amanecer. */
  readonly ciclo = new CicloDiaNoche(this, this.sala);
  /** Empezar de cero: otra partida en la misma sala. */
  readonly reinicio = new ReinicioDeLaPartida(this);
  /** El guion, los NPCs, los ajustes y el reparto. */
  readonly preparativos = new Preparativos(this, this.entorno);
  /** Los recordatorios que ponen las reglas, por su texto. */
  readonly recordatoriosPorTexto = new RecordatoriosPorTexto(this);
  /** Lo que se manda en los despertares. */
  readonly mensajes = new MensajesAlDespertar(this, this.sala);
  /** Los grimorios que se envían a un asiento y los faroles que se copian. */
  readonly grimorios = new GrimoriosEnviados(this);
  /** Las ejecuciones y lo que viene después. */
  readonly ejecuciones = new Ejecuciones(this, this.entorno);
  /** Nominar, dar la palabra y poner la calavera. */
  readonly juicio = new Juicio(this, this.sala);
  /** Los señalamientos en la plaza. */
  readonly senales: SenalesDeLaPlaza = new SenalesDeLaPlaza(this, this.sala);
  /** Lil' Monsta: los esbirros eligen quién lo cuida. */
  readonly lilMonsta: LilMonstaEnJuego = new LilMonstaEnJuego(this);
  /** Las manos: su forma, quién la levanta y quién vota con ella. */
  readonly manos = new ManosDeLaPartida(this, this.sala);
  /** Revelar el grimorio: se acaba la partida. */
  readonly final = new FinalDeLaPartida(this, this.sala);
  /** Se llama cuando la partida cambia sola, sin que nadie pida nada (la votación avanza con el tiempo): quien la usa manda el estado a todos. */
  alCambiarSola: () => void = () => {};
  /** Lo que consultan las habilidades de noche: lo de las reglas y los faroles del demonio. */
  contextoNoche(): ContextoNoche {
    return { ...this.deNoche.reglas(), faroles: () => this.faroles.faroles() };
  }

  /** Los jugadores de la plaza, en orden (ver Sala.jugadores). Se cambian con this.grimorio, no a mano. */
  plaza(): readonly Jugador[] {
    return this.sala.plaza.jugadores();
  }

  /** El jugador al que juega un participante, o null. */
  jugadorDe(participanteId: string): Jugador | null {
    return this.sala.plaza.jugadorDe(participanteId);
  }

  private alQuitarAsiento(jugador: Jugador): void {
    this.grimorio.olvidar(jugador);
    this.nominaciones.alQuitarAsiento(jugador.id);
    this.senalamientos.alQuitarAsiento(jugador.id);
  }
}
