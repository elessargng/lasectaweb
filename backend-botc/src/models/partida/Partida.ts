import { randomUUID } from 'crypto';
import type { Azar } from './azar';
import { FICHAS_RESPUESTA_GUIADA, TARJETAS_DE_LOS_MALVADOS, type EleccionDespertar, type EnvioDespertar, type MensajeDespertar } from './despertar';
import type { FichaEnviada } from './Entregas';
import { NUM_FAROLES, type Alineamiento } from './alineamiento';
import { SALA_FORMAS_MANO, type FormaMano } from '../sala/persona';
import { CAUSAS_DE_ESBIRRO, CAUSAS_FIN_PARTIDA } from './causasFin';
import type { RegistroVotacion } from './tiposPartida';
import type { AsientoDiario, EntradaDiario, FotoAsiento, HechoDiario } from './diario';
import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import { TIPOS_NPC, type TipoPersonaje } from '../catalogo/TipoPersonaje';
import type { Participante } from '../sala/Participantes';
import type { Sala } from '../sala/Sala';
import { AccesoGrimorio } from './AccesoGrimorio';
import { Configuracion, cambiosNoValen } from './Configuracion';
import { Declaraciones } from './Declaraciones';
import { DespertarGuiado, errorDeEleccion } from './DespertarGuiado';
import { componerMensaje } from './mensajeDespertar';
import { componerGrimorio } from './grimorioEnviado';
import { Despertares } from './Despertares';
import { Entregas } from './Entregas';
import type { Diario } from './eventos';
import { votaciones as votacionesDe } from './proyecciones/votaciones';
import { Registro } from './Registro';
import { Faroles } from './Faroles';
import { Fases } from './Fases';
import { Grimorio, identidadDe } from './Grimorio';
import { Guion } from './Guion';
import { Historia, type CambioSinHecho } from './Historia';
import { habilidadesDelGuion } from './habilidades';
import type { ContextoNoche } from './habilidades/HabilidadNocturna';
import { Nominaciones } from './Nominaciones';
import { Npcs } from './Npcs';
import { NPC_GARDENER, NPC_POPE } from './personajesEspeciales';
import { PODERES_BOLSA } from '../personajes';
import { Reglas } from '../personajes/Reglas';
import type { ContextoReglas, RegistroAlNominar } from '../personajes/ReglaPersonaje';
import { cuidadorLilmonsta, DEMONIO_LILMONSTA, esbirrosLilmonsta, recordatorioLilmonsta } from '../personajes/lilMonsta';
import { voudonVivo } from '../personajes/voudon';
import { RelojSala } from './RelojSala';
import { Bolsa } from './Bolsa';
import { Revelacion } from './Revelacion';
import { Senalamientos } from './Senalamientos';
import type { EstadoJugador, Jugador } from './Jugador';
import type { BorradorFichaDto } from '../../dto/sala/BorradorFichaDto';
import type { BorradorDespertarDto } from '../../dto/sala/BorradorDespertarDto';
import type { CambiosAjustesDto } from '../../dto/sala/CambiosAjustesDto';

/** Tras una ejecución, la partida parece acabada: gana un bando, o quedan dos vivos (ver Partida.ejecutar). */
export type FinPropuesto = Alineamiento | 'dosVivos';

/** Lo que la partida necesita saber de fuera de la sala. */
export interface EntornoPartida {
  /** Hay un narrador virtual llevando la partida (él decide cuándo anochece tras ejecutar). */
  hayNarradorVirtual(): boolean;
  /** El azar de la partida: el reparto, la bolsa al azar y las reglas que sortean. */
  azar: Azar;
  /** El guardarraíl del diario (ver Historia); si no se dice, un cambio sin apuntar falla. */
  cambioSinHecho?: CambioSinHecho;
}

/**
 * La partida que se juega en una sala: el guion, la fase, el grimorio, las
 * nominaciones, los despertares… Sus piezas están a la vista: lo que solo toca
 * una se le pide a ella. Aquí está solo lo que coordina varias (anochecer,
 * ejecutar, nominar, empezar otra partida…) y lo que hay que apuntar en el
 * diario. Lee la sala (asientos y participantes) y se entera de lo que cambia en
 * ella; la sala no sabe nada de la partida. No comprueba permisos.
 */
export class Partida {
  constructor(
    private readonly sala: Sala,
    private readonly entorno: EntornoPartida,
  ) {
    // Un asiento que se quita se lleva lo que su jugador tenía en el grimorio (y la nominación y lo que señalaba)
    this.sala.plaza.alQuitar((jugador) => {
      this.grimorio.olvidar(jugador);
      this.nominaciones.alQuitarAsiento(jugador.id);
      this.senalamientos.alQuitarAsiento(jugador.id);
    });
    // El acceso al grimorio es de los visitantes: al cambiar de papel se pierde (y se vuelve a pedir)
    this.sala.participantes.papeles.alCambiarRol((id) => this.acceso.cambiar(id, 'ninguno'));
    this.sala.participantes.salidas.alExpulsar((id, recuerdo) => this.acceso.alExpulsar(id, recuerdo));
    // Lo que se deshace con la historia: la partida
    this.historia.registrar<InstantaneaPartida>('partida', {
      instantanea: () => this.instantanea(),
      restaurar: (i) => this.restaurar(i),
      // El guion no se copia ni se compara entero: por lo que lo distingue
      huella: ({ guion, ...resto }) => JSON.stringify([guion && [guion.nombre, guion.edicion, guion.personajes.map((p) => p.id)], resto]),
      cambioSinHecho,
    });
  }

  /** Por dónde entra todo lo que cambia la partida (ver Historia). */
  readonly historia = new Historia(this.entorno.cambioSinHecho);
  /** Todo lo que pasa en la partida, en orden (el diario, ver Registro y partida/diario). */
  readonly registro = new Registro();
  /** El guion de la partida y sus personajes. */
  readonly guion = new Guion();
  /** Los ajustes de la partida y si se puede conversar en privado. */
  readonly configuracion = new Configuracion();
  /** La fase de la partida y la máquina del tiempo. */
  readonly fases = new Fases();
  /** Quién ha pedido ver el grimorio y a quién se le ha concedido. */
  readonly acceso = new AccesoGrimorio((id) => this.sala.participantes.recuerdoDe(id));
  /** Lo que se hace con los jugadores de la plaza, los apuntes del narrador y la calavera (ver Grimorio). */
  readonly grimorio = new Grimorio({
    jugadores: () => this.sala.plaza.jugadores(),
    personaje: (id) => this.guion.personaje(id),
    noche: () => this.fases.actual().momento === 'noche',
    anotar: (hecho) => this.anotar(hecho),
    asientoDiario: (jugadorId) => this.asientoDiario(jugadorId),
  });
  /** Lo que las reglas de los personajes pueden consultar de la partida. */
  private readonly contextoReglas: ContextoReglas = {
    plaza: () => this.plaza(),
    identidad: (jugador) => identidadDe(jugador),
    alineamiento: (jugador) => this.grimorio.fichas.alineamiento(jugador),
    personaje: (id) => this.guion.personaje(id),
    personajesDelGuion: () => this.guion.actual()?.personajes ?? [],
    percepcion: (jugador) => this.reglas.percepcion(jugador),
    objetivo: (jugador) => this.reglas.objetivo(jugador),
    droison: (jugador) => this.reglas.droison(jugador),
    azar: this.entorno.azar,
  };
  /** Las reglas de los personajes (ver models/personajes); el final de la partida también les pregunta. */
  readonly reglas = new Reglas(this.contextoReglas);
  /** Las nominaciones y votaciones del día (y quién tiene la palabra). */
  readonly nominaciones = new Nominaciones({
    plaza: () => this.plaza(),
    buscar: (id) => this.sala.participantes.buscar(id),
    bajarManos: () => this.sala.participantes.manos.bajarTodas(),
    llevaViajero: (jugador) => {
      const id = identidadDe(jugador);
      return !!id && this.guion.esViajero(id);
    },
    segundosPorFicha: () => this.configuracion.actual().segundosPorFicha,
    sinVoto: (id) => this.sinVoto(id),
    cambiarVoto: (jugadorId, gastado) => this.grimorio.vidas.cambiarVoto(jugadorId, gastado),
    votaSinGastar: (jugador) => this.reglas.voto.votaSinGastar(jugador),
    mayoria: (vivos) => this.reglas.voto.mayoria(vivos),
    valorDelVoto: (jugador, ocupante) => this.reglas.voto.valorDelVoto(jugador, ocupante.dosManos),
    secreta: () => this.votacionSecreta(),
    diario: this.diario(),
    alExpulsar: (jugadorId) => this.grimorio.vidas.cambiarVida(jugadorId, true, 'expulsion'),
    sola: (uso, hacer) => this.historia.hacer('sistema', uso, hacer),
    alCambiarSola: () => this.alCambiarSola(),
  });
  /** El gong y el reloj del narrador. */
  readonly reloj = new RelojSala();
  /** Los despertares de la noche. */
  readonly despertares = new Despertares(
    () => this.plaza(),
    () => this.fases.actual(),
    this.diario(),
  );
  /** El despertar guiado desde el orden de noche (ver DespertarGuiado). */
  readonly guiado = new DespertarGuiado({
    ctx: this.contextoNoche(),
    habilidades: () => habilidadesDelGuion(this.guion.ids()),
    noche: () => this.fases.actual().momento === 'noche',
    despertar: (jugadorId) => this.despertares.despertar(jugadorId),
    despiertos: () => this.despertares.despiertos(),
    mandar: (jugadorId, envio, eleccion, porOtros) => this.mandarDelNarrador(jugadorId, envio, { eleccion, guiado: true, porOtros }),
    porEntender: (jugadorId) => this.despertares.porEntender(jugadorId),
    ponerRecordatorio: (jugadorId, personaje, texto) => this.ponerRecordatorioDe(jugadorId, personaje, texto),
    matarDeNoche: (jugadorId, personaje) => this.grimorio.vidas.cambiarVida(jugadorId, true, personaje),
    enviarGrimorio: (jugadorId) => this.enviarGrimorioDeLaPlaza(jugadorId),
    cambiarPersonaje: (jugadorId, personaje) => this.grimorio.fichas.cambiarPersonaje(jugadorId, personaje),
  });
  /** Los faroles para el demonio (del narrador y de cada asiento). */
  readonly faroles = new Faroles(() => this.sala.plaza.jugadores(), this.diario(), (id) => this.guion.personaje(id));
  /** El final de la partida: qué bando ha ganado y qué fichas se han revelado. */
  readonly revelacion = new Revelacion(() => this.plaza());
  /** Los NPCs en juego y lo que traen (Bootlegger, Storm Catcher, silencio). */
  readonly npcs = new Npcs(() => this.guion.actual());
  /** Lo entregado a cada jugador y los grimorios enviados. */
  readonly entregas = new Entregas(() => this.plaza(), this.diario());
  /** La bolsa: sus fichas, sus reglas y el reparto de personajes. */
  readonly bolsa = new Bolsa({
    plaza: () => this.plaza(),
    esViajero: (id) => this.guion.esViajero(id),
    personaje: (id) => this.guion.personaje(id),
    personajes: () => this.guion.actual()?.personajes ?? [],
    npcs: () => this.npcs.npcs(),
    poderDe: (id) => PODERES_BOLSA.get(id),
    popeEnJuego: () => this.npcs.activo(NPC_POPE),
    reglas: (jugadores, personajes) => this.reglas.repartir(jugadores, personajes),
    darPersonaje: (jugadorId, personaje) => this.grimorio.fichas.repartir(jugadorId, personaje),
    azar: this.entorno.azar,
  });
  /** El señalamiento en curso. */
  readonly senalamientos = new Senalamientos({
    plaza: () => this.plaza(),
    fase: () => this.fases.actual(),
    jugadorDe: (id) => this.jugadorDe(id),
    veGrimorio: (id) => this.acceso.de(id) === 'concedido',
    despertar: (jugadorId) => void this.despertares.despertar(jugadorId),
  });
  /** Las declaraciones del día: quién ha disparado como Exterminador, quién puede declararse Patoso… */
  readonly declaraciones = new Declaraciones();
  /** Recordatorios del orden de noche cambiados a mano (ver SalaDto.recordatoriosNoche). */
  private recordatorios: Record<string, boolean> = {};

  /** Lo que consultan las habilidades de noche: lo de las reglas y los faroles del demonio. */
  contextoNoche(): ContextoNoche {
    return { ...this.contextoReglas, faroles: () => this.faroles.faroles() };
  }

  /**
   * Los jugadores de la plaza, en orden (ver Sala.jugadores). Se cambian con
   * this.grimorio, no a mano.
   */
  plaza(): readonly Jugador[] {
    return this.sala.plaza.jugadores();
  }

  /** El jugador al que juega un participante, o null. */
  jugadorDe(participanteId: string): Jugador | null {
    return this.sala.plaza.jugadorDe(participanteId);
  }

  /**
   * Cambia el guion de la sala. Es otra partida: antes se limpia el grimorio
   * (fichas, bolsa, faroles, registro, fase…, ver limpiarGrimorio).
   */
  cambiarGuion(guion: GuionResueltoDto): void {
    this.limpiarGrimorio();
    this.guion.cambiar(guion);
    // Si el guion trae su imagen de fondo, es la de la sala (luego se puede cambiar)
    if (guion.fondo) this.configuracion.cambiar({ fondo: guion.fondo });
    // La bolsa, los faroles y los NPCs eran de los personajes del otro guion. Los
    // legendarios y lóricos que trae el guion, en juego desde el principio
    this.bolsa.vaciar();
    this.npcs.alCambiarGuion();
    this.entregas.retenerFichas(false);
    this.faroles.vaciar();
  }

  /** Pone en juego un NPC, o lo quita si ya estaba. No comprueba que sea del guion. */
  /**
   * Pone en juego un NPC (un legendario o un lórico, del guion o del catálogo), o lo
   * quita si ya estaba. Devuelve el error, si lo hay.
   */
  alternarNpc(personajeId: string): string | null {
    const personaje = this.guion.personaje(personajeId);
    if (!personaje) return 'Ese personaje no existe.';
    if (!TIPOS_NPC.includes(personaje.tipo as TipoPersonaje)) return 'Como NPC solo van legendarios y lóricos.';
    this.npcs.alternar(personaje.id);
    // Sin el Gardener ya no hay nada que retener: los personajes se entregan (como estén ahora)
    if (this.entregas.fichasRetenidas() && !this.npcs.activo(NPC_GARDENER)) this.entregas.entregarFichas();
    return null;
  }

  /** El personaje bueno que nombra el Storm Catcher (un aldeano o un forastero), o null. Devuelve el error, si lo hay. */
  nombrarStormcatcher(personajeId: string | null): string | null {
    const tipo = personajeId === null ? null : this.guion.personaje(personajeId)?.tipo;
    if (personajeId !== null && tipo !== 'townsfolk' && tipo !== 'outsider') return 'El Storm Catcher nombra un personaje bueno (aldeano o forastero).';
    this.npcs.nombrarStormcatcher(personajeId);
    return null;
  }

  /**
   * Cambia los ajustes de la partida (ver cambiosNoValen). Con narrador virtual, los
   * jugadores siempre tienen su grimorio. Devuelve el error, si lo hay.
   */
  configurar(cambios: CambiosAjustesDto): string | null {
    const error = cambiosNoValen(cambios);
    if (error) return error;
    if (cambios.grimorioJugadores === false && this.entorno.hayNarradorVirtual()) return 'Con narrador virtual, los jugadores siempre tienen su grimorio.';
    this.configuracion.cambiar(cambios);
    return null;
  }

  /**
   * Se llama cuando la partida cambia sola, sin que nadie pida nada (la votación
   * avanza con el tiempo): quien la usa manda el estado a todos.
   */
  alCambiarSola: () => void = () => {};

  /**
   * Se ha revelado el grimorio: se acaba la partida, con lo que ha pasado en ella
   * (su diario, que acaba en «final») y su id. Quien la usa la guarda (las estadísticas).
   */
  alTerminar: (diario: EntradaDiario[], partida: string) => void = () => {};

  /** Apunta algo que pasa en la partida en su diario (ver Registro): todo, en cualquier fase. */
  anotar(hecho: HechoDiario): void {
    this.registro.anotar(hecho, this.fases.actual());
  }

  /** El registro de nominaciones y votaciones de la partida, en el orden en que se nominó (ver proyecciones/votaciones). */
  votaciones(): RegistroVotacion[] {
    return votacionesDe(this.registro.hechos());
  }

  /** El diario, para las piezas que apuntan lo que se hace con ellas. */
  private diario(): Diario {
    return { anotar: (hecho) => this.anotar(hecho), asiento: (jugadorId) => this.asientoDiario(jugadorId) };
  }

  /** Un asiento para el diario: su número, su id y quien se sienta ahora (su nombre y su cuenta). */
  asientoDiario(jugadorId: string): AsientoDiario {
    const plaza = this.plaza();
    const i = plaza.findIndex((a) => a.id === jugadorId);
    const ocupante = plaza[i]?.participanteId ?? null;
    return {
      numero: i + 1,
      nombre: ocupante ? (this.sala.participantes.buscar(ocupante)?.nombre ?? null) : null,
      id: jugadorId,
      userId: this.cuentaDe(ocupante),
    };
  }

  /** El id de usuario de un participante con cuenta, o null (invitado, o ya no está). */
  private cuentaDe(participanteId: string | null): string | null {
    return this.sala.participantes.cuentaDe(participanteId);
  }

  private cuentaDelAsiento(jugadorId: string): string | null {
    return this.cuentaDe(this.plaza().find((a) => a.id === jugadorId)?.participanteId ?? null);
  }

  /** Cómo está ahora la plaza, asiento a asiento (para el diario). */
  private fotoDeLaPlaza(): FotoAsiento[] {
    return this.plaza().map((a, i) => {
      const personaje = identidadDe(a);
      return {
        id: a.id,
        numero: i + 1,
        nombre: a.participanteId ? (this.sala.participantes.buscar(a.participanteId)?.nombre ?? null) : null,
        userId: this.cuentaDe(a.participanteId),
        personaje,
        ficha: a.personaje && a.personaje !== personaje ? a.personaje : null,
        alineamiento: this.grimorio.fichas.alineamiento(a),
        muerto: a.muerto,
        droison: this.reglas.droison(a) ?? null,
      };
    });
  }

  /**
   * Anochece (desde la preparación, la noche 1; desde un día, la siguiente
   * noche): se cierra la nominación abierta y se quitan la calavera y el récord
   * de votos del día.
   */
  irANoche(): void {
    const calavera = this.grimorio.marca.calavera();
    const desdePreparacion = this.fases.actual().momento === 'preparacion';
    this.fases.anochecer();
    this.anotar({
      tipo: 'anochece',
      desdePreparacion,
      plaza: this.fotoDeLaPlaza(),
      calavera: calavera && this.sala.plaza.jugador(calavera.jugadorId) ? this.asientoDiario(calavera.jugadorId) : null,
    });
    // Otra noche: el despertar guiado empieza de cero
    this.guiado.olvidar();
    // Lo que se señaló de día no sigue de noche (lo verían otros); el reloj tampoco
    this.senalamientos.terminar();
    this.reloj.quitarReloj();
    this.nominaciones.cerrarNominacion();
    this.grimorio.marca.desmarcar();
    this.nominaciones.ponerRecordDelDia(null);
  }

  /**
   * Amanece: el día de la misma noche. Los despertares de la noche se acaban: no
   * se ven de día y la noche siguiente empieza sin ellos.
   */
  amanecer(): void {
    this.fases.amanecer();
    this.anotar({ tipo: 'amanece', plaza: this.fotoDeLaPlaza() });
    this.despertares.cerrarTodos();
    // Lo de la noche no se ve de día (y el reloj se quita)
    this.senalamientos.terminar();
    this.reloj.quitarReloj();
  }


  /**
   * Cómo está ahora la partida (una copia, sin referencias vivas salvo el guion, que
   * no cambia): para volver a ello (ver restaurar). No lleva lo que es de la sala:
   * quién se sienta dónde, los ajustes, el acceso al grimorio ni el reloj.
   */
  instantanea(): InstantaneaPartida {
    return {
      guion: this.guion.instantanea(),
      fase: this.fases.instantanea(),
      grimorio: this.grimorio.instantanea(),
      nominaciones: this.nominaciones.instantanea(),
      despertares: this.despertares.instantanea(),
      guiado: this.guiado.instantanea(),
      faroles: this.faroles.instantanea(),
      revelacion: this.revelacion.instantanea(),
      npcs: this.npcs.instantanea(),
      entregas: this.entregas.instantanea(),
      bolsa: this.bolsa.instantanea(),
      senalamiento: this.senalamientos.instantanea(),
      declaraciones: this.declaraciones.instantanea(),
      recordatorios: { ...this.recordatorios },
      registro: this.registro.instantanea(),
    };
  }

  /** Vuelve a como estaba la partida en una instantánea (ver instantanea). */
  restaurar(i: InstantaneaPartida): void {
    this.guion.restaurar(i.guion);
    this.fases.restaurar(i.fase);
    this.grimorio.restaurar(i.grimorio);
    this.nominaciones.restaurar(i.nominaciones);
    this.despertares.restaurar(i.despertares);
    this.guiado.restaurar(i.guiado);
    this.faroles.restaurar(i.faroles);
    this.revelacion.restaurar(i.revelacion);
    this.npcs.restaurar(i.npcs);
    this.entregas.restaurar(i.entregas);
    this.bolsa.restaurar(i.bolsa);
    this.senalamientos.restaurar(i.senalamiento);
    this.declaraciones.restaurar(i.declaraciones);
    this.recordatorios = { ...i.recordatorios };
    this.registro.restaurar(i.registro);
  }

  recordatoriosNoche(): Record<string, boolean> {
    return { ...this.recordatorios };
  }

  /**
   * Pone (true) o quita (false) a mano la ficha recordatorio de una fila del orden
   * de noche: un personaje del guion, 'esbirros' o 'demonios'. Devuelve el error, si lo hay.
   */
  cambiarRecordatorio(id: string, activo: boolean): string | null {
    if (id !== 'esbirros' && id !== 'demonios' && !this.guion.personaje(id)) return 'Ese personaje no está en el guion.';
    this.recordatorios[id] = activo;
    return null;
  }

  /**
   * Un mensaje en un despertar (ver componerMensaje). El narrador manda una ficha o
   * una tarjeta a los de esos asientos (a uno, en su despertar; a varios, de noche,
   * despertando a los que aún no lo están); `virtual`: lo manda el narrador virtual.
   * El jugador (participanteId), solo fichas al narrador, en el suyo. Si su habilidad
   * le ha pedido que elija (el despertar guiado), solo contesta con a quiénes elige;
   * por un asiento libre (cuenta como un jugador) elige el narrador. Devuelve el error, si lo hay.
   */
  enviarAlDespertar(
    de: { narrador: string[]; virtual: boolean } | { jugador: string },
    borrador: BorradorDespertarDto,
  ): string | null {
    const narra = 'narrador' in de;
    const jugadorIds = narra ? de.narrador : [this.despertares.asientoDespiertoDe(de.jugador)].filter((id): id is string => !!id);
    if (!jugadorIds.length || jugadorIds.some((id) => !this.sala.plaza.jugador(id))) return 'Ese despertar ya no está abierto.';
    // A uno solo, en su despertar; a varios, también a los que aún no están despiertos (de noche)
    const despiertaMas = jugadorIds.length > 1 && this.fases.actual().momento === 'noche';
    if (!despiertaMas && jugadorIds.some((id) => !this.despertares.hayDespertar(id))) return 'Ese despertar ya no está abierto.';
    const mensaje = this.componerMensaje(borrador, narra);
    if ('error' in mensaje) return mensaje.error;
    const destinos = jugadorIds.map((jugadorId) => {
      const libre = !this.plaza().find((a) => a.id === jugadorId)?.participanteId;
      const pide = !narra || libre ? this.guiado.eleccionPendiente(jugadorId) : null;
      return { jugadorId, pide, eligiendo: !!pide && (!narra || mensaje.ficha === 'jugador') };
    });
    for (const { jugadorId, pide, eligiendo } of destinos) {
      if (pide && eligiendo) {
        const error = errorDeEleccion(pide, mensaje, jugadorId);
        if (error) return error;
      }
      // A lo demás del despertar guiado, el jugador solo contesta «Entendido» o con un texto
      if (!narra && !pide && this.despertares.respuestaGuiada(jugadorId) && !(mensaje.ficha && FICHAS_RESPUESTA_GUIADA.includes(mensaje.ficha))) {
        return 'Contesta «Entendido» o escribe un mensaje al narrador.';
      }
    }
    for (const { jugadorId, eligiendo } of destinos) {
      if (!this.despertares.hayDespertar(jugadorId)) this.despertares.despertar(jugadorId);
      // «Tú eres»: su ficha pasa a ser la que se le dice (con alineamiento, solo si se le dice)
      // Lo que escribe el narrador virtual en un despertar guiado (que diga «Entendido»)
      // lo sigue siendo: el jugador sigue contestando solo «Entendido» o un texto
      if (narra) this.mandarDelNarrador(jugadorId, mensaje, { guiado: de.virtual && this.despertares.respuestaGuiada(jugadorId) });
      else this.despertares.enviar(jugadorId, { ...mensaje, autor: jugadorId });
      if (eligiendo) this.guiado.alElegir(jugadorId, mensaje.jugadores);
      // Entendido lo anterior (lo dice el jugador, o el narrador a lo que eligió): le llega lo siguiente de su cola
      if (mensaje.ficha === 'entendido') this.guiado.alEntender(jugadorId);
    }
    return null;
  }

  /**
   * El despertar guiado, revisado: el narrador manda lo que ha decidido (una de las
   * opciones, o cambiada) al de una fila que había que revisar. Devuelve el error, si lo hay.
   */
  resolverHabilidad(personajeId: string, borrador: BorradorDespertarDto): string | null {
    const mensaje = this.componerMensaje(borrador, true);
    return 'error' in mensaje ? mensaje.error : this.guiado.resolver(personajeId, mensaje);
  }

  /** El Imp se ha elegido a sí mismo: el nuevo es el de ese asiento. Devuelve el error, si lo hay. */
  elegirNuevoImp(jugadorId: string): string | null {
    return this.sala.plaza.jugador(jugadorId) ? this.guiado.elegirNuevoImp(jugadorId) : 'Ese asiento ya no existe.';
  }

  /** El mensaje de un despertar, limpio (ver componerMensaje); con tarjetas, si lo manda el narrador. */
  private componerMensaje(borrador: BorradorDespertarDto, conTarjetas: boolean) {
    return componerMensaje(borrador, conTarjetas, { hayAsiento: (id) => !!this.sala.plaza.jugador(id), personaje: (id) => this.guion.personaje(id) });
  }

  /**
   * Manda algo del narrador a un asiento despierto (`guiado`: desde el despertar guiado);
   * con «Tú eres», su ficha pasa a ser la que se le dice.
   */
  mandarDelNarrador(
    jugadorId: string,
    envio: EnvioDespertar,
    {
      eleccion,
      guiado = false,
      // La información de los malvados (guiada o a mano) no es por su habilidad
      porOtros = !!envio.tarjeta && TARJETAS_DE_LOS_MALVADOS.includes(envio.tarjeta),
    }: { eleccion?: EleccionDespertar; guiado?: boolean; porOtros?: boolean } = {},
  ): void {
    this.despertares.enviar(jugadorId, { ...envio, autor: 'narrador', guiado, porOtros, ...(eleccion ? { eleccion } : {}) });
    if (envio.tarjeta === 'tuEres') this.entregas.comunicarFicha(jugadorId, envio.personajes, envio.alineamiento);
  }

  /** Pone un recordatorio de un personaje por su texto (en el original), único en la plaza (ver recordatorioQueSobra). */
  private ponerRecordatorioDe(jugadorId: string, personajeId: string, texto: string): void {
    const textos = this.guion.personaje(personajeId)?.recordatorios ?? [];
    const indice = textos.findIndex((t) => t.toLowerCase() === texto.toLowerCase());
    if (indice < 0) return;
    const sobra = this.grimorio.recordatorios.recordatorioQueSobra(jugadorId, personajeId, indice);
    if (sobra) this.grimorio.recordatorios.quitarRecordatorio(sobra.jugadorId, sobra.recordatorioId);
    this.grimorio.recordatorios.ponerRecordatorio(jugadorId, { personaje: personajeId, indice, texto: textos[indice] });
  }

  /** Envía a quien se sienta en un asiento el grimorio tal como está, con los faroles del demonio (el Espía); a un asiento libre, nada. */
  private enviarGrimorioDeLaPlaza(jugadorId: string): void {
    const plaza = this.plaza();
    if (!plaza.find((a) => a.id === jugadorId)?.participanteId) return;
    const fichas: FichaEnviada[] = plaza.map((a) => ({
      jugadorId: a.id,
      personaje: a.personaje,
      alineamiento: a.alineamiento,
      muerto: a.muerto,
      recordatorios: a.recordatorios.map((r) => ({ ...r, id: randomUUID() })),
    }));
    this.entregas.enviarGrimorio(jugadorId, fichas, this.faroles.faroles().filter((id): id is string => !!id));
  }

  /**
   * Deja la partida como al principio, en la preparación: sin registro de
   * votaciones, todas las fichas vivas, sin personaje y sin calavera, la bolsa
   * vacía, sin nominación y nadie con acceso al grimorio (las peticiones
   * pendientes siguen). Los jugadores siguen en sus asientos.
   */
  limpiarGrimorio(): void {
    this.nominaciones.cerrarNominacion();
    this.senalamientos.terminar();
    this.reloj.quitarReloj();
    this.npcs.nuevaPartida();
    this.nominaciones.olvidarTodo();
    this.grimorio.limpiar();
    this.bolsa.olvidar();
    this.entregas.olvidar();
    this.faroles.vaciar();
    this.revelacion.olvidar();
    this.acceso.nuevaPartida();
    this.despertares.cerrarTodos();
    this.guiado.olvidar();
    this.declaraciones.olvidar();
    this.recordatorios = {};
    this.fases.nuevaPartida();
    // Lo que se apunte desde ahora es de otra partida
    this.anotar({ tipo: 'nuevaPartida', partida: randomUUID() });
  }

  /** Las votaciones son secretas (el Organ Grinder, ver personajes/organGrinder.ts). */
  votacionSecreta(): boolean {
    return this.reglas.voto.votacionSecreta();
  }

  /**
   * Abre la nominación. Lo que pase al nominar lo dicen las reglas (ver
   * ReglaPersonaje.alNominar): con la Virgen, su recordatorio y, si toca, la
   * ejecución al momento de quien nomina (se cierra la nominación). Si depende de
   * cómo registra quien nomina (el Espía) y `registro` no lo dice, no se nomina:
   * se devuelve la pregunta, para volver a nominar con la respuesta (y nadie ve
   * nada hasta entonces). Devuelve la ejecución (ver ejecutar) o null; si algún
   * asiento ya no está, el error.
   */
  nominar(
    desde: string,
    hasta: string,
    registro: RegistroAlNominar = {},
  ): { error: string } | { pregunta: 'comoAldeano' } | { anochece: boolean; final: FinPropuesto | null } | null {
    const plaza = this.plaza();
    const nominador = plaza.find((a) => a.id === desde);
    const nominado = plaza.find((a) => a.id === hasta);
    if (!nominador || !nominado) return { error: 'Ese asiento ya no existe.' };
    // Pedir la expulsión de un viajero no es nominar
    const efectos = nominador && nominado && !this.bolsa.reparto.llevaViajero(nominado) ? this.reglas.ejecuciones.alNominar(nominador, nominado, registro) : null;
    if (efectos && 'pregunta' in efectos) return efectos;
    this.nominaciones.nominar(desde, hasta);
    if (!efectos) return null;
    for (const r of efectos.recordatorios) this.ponerRecordatorioDe(hasta, r.personaje, r.texto);
    if (!efectos.ejecutaAlNominador) return null;
    this.nominaciones.cerrarNominacion();
    return this.ejecutar(desde);
  }

  /** En la nominación, da la palabra a un participante (los demás jugadores callan) o, con null, a todos. Devuelve el error, si lo hay. */
  darPalabra(participanteId: string | null): string | null {
    if (participanteId !== null && !this.sala.participantes.buscar(participanteId)) return 'Esa persona ya no está en la sala.';
    return this.nominaciones.darPalabra(participanteId);
  }

  /**
   * Pone o quita la calavera a la ficha de un asiento (solo una puede llevarla) y,
   * si `cerrarNominacion`, cierra la nominación. Si se marca al nominado de una
   * nominación ya votada, se guardan sus votos (el narrador los ve, para saber si
   * otra votación empata). Devuelve el error, si lo hay.
   */
  marcar(jugadorId: string, marcado: boolean, cerrarNominacion: boolean): string | null {
    if (!this.sala.plaza.jugador(jugadorId)) return 'Ese asiento ya no existe.';
    const n = this.nominaciones.nominacion();
    const votos = n?.votacion?.terminada && n.hasta === jugadorId ? n.votacion.votos : null;
    this.grimorio.marca.marcar(jugadorId, marcado, votos);
    if (cerrarNominacion) this.nominaciones.cerrarNominacion();
    return null;
  }

  /** Quita la calavera a quien la lleve y, como marcar, cierra la nominación. */
  desmarcar(): void {
    this.grimorio.marca.desmarcar();
    this.nominaciones.cerrarNominacion();
  }

  /**
   * Mientras hay un señalamiento (también congelado, hasta que el narrador lo quite),
   * quien lo ve no levanta la mano: las manos de señalar van en las fichas. De noche,
   * quien no lo ve sigue igual (así no sabe que lo hay).
   */
  manosBloqueadas(participante: Participante): boolean {
    return this.senalamientos.veSenalamiento(participante);
  }

  /** Empieza un señalamiento (ver Senalamientos.empezar); quien lo ve baja la mano. Devuelve el error, si lo hay. */
  empezarSenalamiento(datos: Parameters<Senalamientos['empezar']>[0]): string | null {
    const error = this.senalamientos.empezar(datos);
    if (error) return error;
    // Quien lo ve baja la mano (no se puede levantar mientras dure)
    for (const participante of this.sala.participantes.participantes()) {
      if (participante.manoLevantada && this.senalamientos.veSenalamiento(participante)) {
        this.sala.participantes.manos.levantar(participante.id, false);
      }
    }
    return null;
  }

  /**
   * Lil' Monsta (de noche, con él en el guion, sin demonio y con un esbirro de más):
   * despierta a los esbirros vivos y señalan, sin cuenta atrás, hasta que todos
   * eligen al mismo (ese lo cuida: ver senalar). Si no se puede, el error.
   */
  empezarLilmonsta(): string | null {
    const esbirros = this.esbirrosLilmonsta();
    if (!esbirros) return "Lil' Monsta se empieza de noche, sin demonio en la plaza y con un esbirro de más.";
    return this.empezarSenalamiento({
      tipo: 'lilmonsta',
      mensaje: "Esbirros, elegid quién cuida de Lil' Monsta",
      segundos: null,
      senaladores: esbirros,
      objetivos: esbirros,
    });
  }

  /**
   * El jugador de un asiento que señala, señala a otro (null: deja de señalar).
   * Con Lil' Monsta, cuando todos los esbirros sentados señalan al mismo, se
   * congela y ese lleva su «Is The Demon». Devuelve el error, si lo hay.
   */
  senalar(participanteId: string, objetivo: string | null): string | null {
    const error = this.senalamientos.senalar(participanteId, objetivo);
    const desde = this.jugadorDe(participanteId);
    if (!error && desde) {
      this.anotar({ tipo: 'senala', asiento: this.asientoDiario(desde.id), objetivo: objetivo === null ? null : this.asientoDiario(objetivo) });
    }
    if (!error && objetivo !== null && this.senalamientos.senalamiento()?.tipo === 'lilmonsta') this.resolverLilmonsta();
    return error;
  }

  /** Lil' Monsta: si todos los esbirros sentados señalan al mismo, ese lo cuida (ver personajes/lilMonsta.ts). */
  private resolverLilmonsta(): void {
    const s = this.senalamientos.senalamiento();
    const cuidador = s && cuidadorLilmonsta(this.contextoReglas, s);
    if (!cuidador) return;
    this.senalamientos.congelar();
    // Su «Is The Demon» pasa al que lo cuida (solo hay uno)
    const r = recordatorioLilmonsta(this.contextoReglas);
    if (!r) return;
    this.grimorio.recordatorios.quitarDeTodas(DEMONIO_LILMONSTA, r.indice);
    this.grimorio.recordatorios.ponerRecordatorio(cuidador, { personaje: DEMONIO_LILMONSTA, indice: r.indice, texto: r.texto });
  }

  /** Se puede empezar Lil' Monsta: los asientos de los esbirros vivos, o null (ver personajes/lilMonsta.ts). */
  esbirrosLilmonsta(): string[] | null {
    return esbirrosLilmonsta(this.contextoReglas, {
      noche: this.fases.actual().momento === 'noche',
      enElGuion: !!this.guion.actual()?.personajes.some((p) => p.id === DEMONIO_LILMONSTA),
      esbirrosQueTocan: this.bolsa.reparto.distribucion().esbirros,
    });
  }

  /**
   * El jugador despierto de ese participante copia en sus faroles los personajes
   * que el narrador le ha enseñado con «Estos personajes no están en juego» (los
   * de esa tarjeta, que tiene que estar en su despertar). Devuelve el error, si lo hay.
   */
  copiarFaroles(participanteId: string, personajes: readonly string[]): string | null {
    const jugadorId = this.despertares.asientoDespiertoDe(participanteId);
    if (!jugadorId) return 'No tienes ningún despertar abierto.';
    const mismos = (m: MensajeDespertar) =>
      m.autor === 'narrador' &&
      m.tarjeta === 'noEnJuego' &&
      m.personajes.length === personajes.length &&
      m.personajes.every((id, i) => id === personajes[i]);
    const hilo = this.despertares.despertares().find((d) => d.jugador === jugadorId);
    if (!hilo?.mensajes.some(mismos)) return 'El narrador no te ha enseñado esos personajes.';
    this.faroles.copiarFaroles(jugadorId, personajes.slice(0, NUM_FAROLES));
    return null;
  }

  /**
   * Envía un grimorio (el Espía, la Viuda) a quien se sienta en un asiento: una copia
   * del de la partida que el narrador puede haber cambiado (ver componerGrimorio).
   * Devuelve el error, si lo hay.
   */
  enviarGrimorio(jugadorId: string, fichas: readonly BorradorFichaDto[], faroles: readonly string[]): string | null {
    const destino = this.plaza().find((a) => a.id === jugadorId);
    if (!destino) return 'Ese asiento ya no existe.';
    if (!destino.participanteId) return 'En ese asiento no hay nadie a quien enviárselo.';
    const grimorio = componerGrimorio(fichas, faroles, {
      hayAsiento: (id) => this.plaza().some((a) => a.id === id),
      personaje: (id) => this.guion.personaje(id),
      iconoDeRecordatorio: (icono) => this.grimorio.recordatorios.iconoDeRecordatorio(icono),
    });
    if ('error' in grimorio) return grimorio.error;
    this.entregas.enviarGrimorio(jugadorId, grimorio.fichas, grimorio.faroles);
    return null;
  }

  /**
   * Un jugador o un narrador elige la forma de su mano: una de SALA_FORMAS_MANO o un
   * personaje del guion (su icono). Devuelve el error, si lo hay.
   */
  elegirMano(participanteId: string, forma: string): string | null {
    if (!SALA_FORMAS_MANO.includes(forma) && !this.guion.personaje(forma)) return 'Forma de mano desconocida.';
    this.sala.participantes.manos.elegirForma(participanteId, forma as FormaMano);
    return null;
  }

  /**
   * Un jugador o un narrador levanta (una o, `dos`, las dos: la Banshee) o baja la
   * mano. Mientras se señala no se levanta, ni un jugador sin voto (un muerto que lo
   * ha gastado, o con el Voudon vivo). La del narrador no vota: es para hacerse ver.
   * Devuelve el error, si lo hay.
   */
  levantarMano(participanteId: string, levantada: boolean, dos = false): string | null {
    const yo = this.sala.participantes.buscar(participanteId);
    if (!yo) return 'No estás en la sala.';
    if (levantada && this.manosBloqueadas(yo)) return 'Mientras se señala no se puede levantar la mano.';
    if (levantada && yo.rol === 'jugador' && this.sinVoto(yo.id)) {
      return this.voudonVivo() ? 'Con el Voudon vivo, solo votan él y los muertos.' : 'Ya has gastado tu voto: no puedes levantar la mano.';
    }
    this.sala.participantes.manos.levantar(yo.id, levantada, levantada && dos);
    return null;
  }

  /**
   * El narrador responde a un visitante que pide ver el grimorio: se lo concede (y ya
   * no lo pierde mientras sea visitante: lo ha visto) o no. Devuelve el error, si lo hay.
   */
  responderAcceso(participanteId: string, conceder: boolean): string | null {
    const quien = this.sala.participantes.buscar(participanteId);
    if (!quien || quien.rol !== 'visitante') return 'Esa persona ya no es visitante de la sala.';
    if (this.acceso.de(quien.id) !== 'solicitado') return 'Esa persona ya no lo está pidiendo.';
    this.acceso.cambiar(quien.id, conceder ? 'concedido' : 'ninguno');
    return null;
  }

  /**
   * Revela el grimorio, si lo que ha pasado cuadra: las causas (CAUSAS_FIN_PARTIDA)
   * son de personajes en juego (quien es de verdad cada uno) y las de esbirro (la
   * Doncel cazada) dicen qué asiento fue, uno que es esbirro de verdad. Si no, el
   * error. Ver empezarRevelacion.
   */
  revelarGrimorio(ganador: Alineamiento, causas: readonly string[], esbirros: Readonly<Record<string, string>>): string | null {
    const enJuego = new Set(this.plaza().map((a) => identidadDe(a)));
    if (causas.some((c) => !CAUSAS_FIN_PARTIDA.includes(c) || !enJuego.has(c))) return 'Hay un personaje que no está en juego.';
    const esEsbirro = (jugadorId: string | undefined) => {
      const jugador = this.plaza().find((a) => a.id === jugadorId);
      const quien = jugador ? identidadDe(jugador) : null;
      return !!quien && this.guion.personaje(quien)?.tipo === 'minion';
    };
    const deEsbirro = causas.filter((c) => CAUSAS_DE_ESBIRRO.includes(c));
    if (deEsbirro.some((c) => !esEsbirro(esbirros[c]))) return 'Elige qué esbirro descubrió a la Doncel.';
    this.empezarRevelacion(ganador, [...new Set(causas)], Object.fromEntries(deEsbirro.map((c) => [c, esbirros[c]])));
    return null;
  }

  /**
   * Empieza a revelar el grimorio: ha ganado ese bando (y lo que haya pasado, ver
   * CAUSAS_FIN_PARTIDA) y todas las fichas se dan la vuelta.
   */
  empezarRevelacion(ganador: Alineamiento, causas: string[] = [], esbirros: Record<string, string> = {}): void {
    // Se acaba todo lo que corre: la nominación (y su cuenta atrás o votación), el reloj y el señalamiento
    this.nominaciones.cerrarNominacion();
    this.reloj.quitarReloj();
    this.senalamientos.terminar();
    this.revelacion.empezar(ganador, causas);
    // Se acaba la partida. Las causas de esbirro (la Doncel cazada), de la cuenta del
    // esbirro que eligió el narrador
    this.anotar({
      tipo: 'final',
      ganador,
      causas: causas.map((id) => {
        const asiento = esbirros[id];
        if (!asiento) return { id };
        return { id, userId: this.cuentaDelAsiento(asiento) };
      }),
      plaza: this.fotoDeLaPlaza(),
      narradores: this.sala.participantes.papeles.narradores().map((p) => ({ userId: this.cuentaDe(p.id), nombre: p.nombre })),
      npcs: this.npcs.npcs(),
      guion: this.guion.actual()?.nombre ?? null,
      edicion: this.guion.actual()?.edicion ?? null,
    });
    this.alTerminar(this.registro.hechos(), this.registro.partida());
  }

  /**
   * Ejecuta al de un asiento (el que lleva la calavera): muere como al matarlo,
   * salvo que no le llegue (ver Objetivo: el Marinero, el Bufón), y se le ponen los
   * recordatorios de los personajes que funcionan con las ejecuciones (ver Reglas). Luego anochece, salvo si una regla lo impide (el
   * Carnicero vivo: puede haber otra ejecución) o si la partida parece acabada
   * (`final`, ver finPropuesto): entonces decide el narrador si se va a la noche o
   * se revela el grimorio. Devuelve si ha anochecido y el final, o null si el
   * asiento no existe.
   */
  ejecutar(jugadorId: string): { anochece: boolean; final: FinPropuesto | null } | null {
    const jugador = this.plaza().find((a) => a.id === jugadorId);
    if (!jugador) return null;
    this.anotar({ tipo: 'ejecucion', asiento: this.asientoDiario(jugador.id) });
    // Los recordatorios de los personajes que funcionan con las ejecuciones (ver Reglas)
    for (const { personaje, texto, unico } of this.reglas.ejecuciones.recordatoriosAlEjecutar(jugador)) {
      const textos = this.guion.personaje(personaje)?.recordatorios;
      const indice = textos?.findIndex((t) => t.toLowerCase() === texto.toLowerCase()) ?? -1;
      if (indice < 0) continue;
      if (unico) this.grimorio.recordatorios.quitarDeTodas(personaje, indice);
      this.grimorio.recordatorios.ponerRecordatorio(jugador.id, { personaje, indice, texto: textos![indice] });
    }
    // Ninguna regla deja elegir al ejecutar: el primer desenlace, el que toca
    const [{ a, gasta }] = this.reglas.objetivo(jugador).recibe({ origen: 'ejecucion', personaje: null, efecto: 'matar' });
    if (gasta) this.ponerRecordatorioDe(gasta.asiento, gasta.personaje, gasta.texto);
    if (a) this.grimorio.vidas.cambiarVida(a.id, true, 'ejecucion');
    // Los vivos que quedan: los asientos (también los libres, que cuentan como jugadores)
    // sin muerte, sin contar a los viajeros
    const vivos = this.plaza().filter((a) => !a.muerto && !a.muertePendiente && !this.bolsa.reparto.llevaViajero(a));
    const final = this.finPropuesto(vivos, jugador);
    // Con narrador virtual, anochece él cuando acaba de decirlo (o revela, si se acaba la partida)
    const anochece = !final && !this.entorno.hayNarradorVirtual() && this.reglas.ejecuciones.anocheceTrasEjecutar();
    if (anochece) this.irANoche();
    return { anochece, final };
  }

  /**
   * El narrador ejecuta al que lleva la calavera (ver ejecutar; la Virgen, en
   * cambio, ejecuta a quien la nomina sin ella). Devuelve el error, o si quedan dos vivos.
   */
  ejecutarConCalavera(jugadorId: string): { error: string } | { final: FinPropuesto | null } {
    const jugador = this.plaza().find((a) => a.id === jugadorId);
    if (!jugador) return { error: 'Ese asiento ya no existe.' };
    if (this.grimorio.marca.calavera()?.jugadorId !== jugador.id) return { error: 'Solo se ejecuta a quien lleva la calavera.' };
    const { final } = this.ejecutar(jugador.id) ?? { final: null };
    return { final };
  }

  /**
   * Tras ejecutar, si la partida parece acabada según el grimorio, el narrador
   * decide: quién gana si lo dice un personaje (el Santo ejecutado, ver
   * ReglaPersonaje.ganador) o el bueno si el demonio ha muerto y nadie lo hereda;
   * si no, «dosVivos» si quedan dos o menos. Con narrador virtual solo lo de los
   * dos vivos: el final lo comprueba él. Sin ningún demonio en el grimorio
   * (no se usan las fichas), tampoco se propone nada más.
   */
  private finPropuesto(vivos: readonly Jugador[], ejecutado: Jugador): FinPropuesto | null {
    const dosVivos = vivos.length <= 2 ? 'dosVivos' : null;
    if (this.entorno.hayNarradorVirtual() || !this.plaza().some((a) => this.reglas.esDemonio(a))) return dosVivos;
    const hayDemonio = vivos.some((a) => this.reglas.esDemonio(a));
    const ganador = this.reglas.ganador({ vivos, ejecutado, sinEjecucion: false, hayDemonio });
    if (ganador) return ganador;
    if (!hayDemonio && !this.reglas.heredarDemonio(vivos)) return 'bueno';
    return dosVivos;
  }

  /**
   * Reparte al azar los personajes de la bolsa entre los asientos que no llevan
   * viajero (tiene que haber en la bolsa tantos como esos asientos). Con el
   * Gardener, los jugadores no los ven hasta que el narrador los entregue.
   * Devuelve el error, si lo hay.
   */
  repartirPersonajes(): string | null {
    const hacen = this.bolsa.reparto.fichasParaRepartir();
    const hay = this.bolsa.fichas().length;
    if (hacen === 0) return 'No hay asientos a los que repartir.';
    if (hay !== hacen) return `En la bolsa tiene que haber ${hacen} personajes y hay ${hay}.`;
    this.bolsa.reparto.repartir();
    if (this.npcs.activo(NPC_GARDENER)) this.entregas.retenerFichas(true);
    else this.entregas.entregarFichas();
    return null;
  }

  /** No puede votar: no está sentado, o las reglas dicen que no (ver Reglas.puedeVotar). */
  sinVoto(participanteId: string): boolean {
    const jugador = this.jugadorDe(participanteId);
    if (!jugador) return true;
    // En la expulsión de un viajero vota cualquiera (los muertos, sin gastar su voto)
    if (this.nominaciones.esExpulsion()) return false;
    return !this.reglas.voto.puedeVotar(jugador);
  }

  /**
   * Los jugadores solo pueden conversar en privado con sus vecinos (la Institutriz
   * viva). Se llama así por ella, que es quien lo pide (ver personajes/institutriz.ts).
   */
  institutrizViva(): boolean {
    return this.reglas.voto.soloVecinos();
  }

  /** El Voudon está vivo en la plaza (ver personajes/voudon.ts). */
  voudonVivo(): boolean {
    return voudonVivo(this.contextoReglas);
  }

  /** Puede votar con las dos manos (dos votos): la Banshee con su habilidad (ver personajes/banshee.ts). */
  puedeVotarDoble(participanteId: string): boolean {
    const jugador = this.jugadorDe(participanteId);
    return !!jugador && this.reglas.voto.votaDoble(jugador);
  }
}

/** La partida en un momento (ver Partida.instantanea). */
export interface InstantaneaPartida {
  guion: ReturnType<Guion['instantanea']>;
  fase: ReturnType<Fases['instantanea']>;
  grimorio: ReturnType<Grimorio['instantanea']>;
  nominaciones: ReturnType<Nominaciones['instantanea']>;
  despertares: ReturnType<Despertares['instantanea']>;
  guiado: ReturnType<DespertarGuiado['instantanea']>;
  faroles: ReturnType<Faroles['instantanea']>;
  revelacion: ReturnType<Revelacion['instantanea']>;
  npcs: ReturnType<Npcs['instantanea']>;
  entregas: ReturnType<Entregas['instantanea']>;
  bolsa: ReturnType<Bolsa['instantanea']>;
  senalamiento: ReturnType<Senalamientos['instantanea']>;
  declaraciones: ReturnType<Declaraciones['instantanea']>;
  recordatorios: Record<string, boolean>;
  /** Cuántos hechos había apuntados (ver Registro.instantanea). */
  registro: number;
}

/**
 * El guardarraíl del diario (ver Historia): lo que tiene que quedar apuntado si
 * cambia (la fase; de cada jugador que estaba antes y sigue, su personaje,
 * alineamiento, vida, voto y recordatorios; los mensajes de los despertares; los
 * faroles; los votos de la votación; quién gana). Si algo de eso cambia sin que
 * se apunte nada, qué ha cambiado. Lo demás (notas, la noche guiada por dentro,
 * NPCs, bolsa, señalamiento…) no cuenta; quitar o añadir asientos es de la sala.
 */
function cambioSinHecho(antes: InstantaneaPartida, despues: InstantaneaPartida): string | null {
  if (despues.registro > antes.registro) return null;
  const jugador = ([, j]: [string, EstadoJugador]) =>
    JSON.stringify([j.personaje, j.alineamiento, j.muerto || j.muertePendiente, j.votoGastado, j.recordatorios.map((r) => [r.personaje, r.indice, r.texto])]);
  const jugadoresDespues = new Map(despues.grimorio.jugadores.map((e) => [e[0], jugador(e)]));
  const vigilado: [string, (i: InstantaneaPartida) => unknown][] = [
    ['la fase', (i) => [i.fase.momento, i.fase.numero]],
    ['los mensajes de los despertares', (i) => i.despertares.reduce((n, h) => n + h.mensajes.length, 0)],
    ['los faroles', (i) => [i.faroles.delNarrador, i.faroles.deJugadores.map(([id, f]) => [id, f.faroles, f.enUso])]],
    // Los votos, mientras sigue la misma votación (empezarla o cerrarla no es votar)
    ['los votos de la votación', (i) => (antes.nominaciones.enCurso?.votacion && despues.nominaciones.enCurso?.votacion ? i.nominaciones.enCurso?.votacion?.votos : null)],
    ['quién gana', (i) => i.revelacion && [i.revelacion.ganador, i.revelacion.causas]],
  ];
  for (const [que, de] of vigilado) if (JSON.stringify(de(antes)) !== JSON.stringify(de(despues))) return que;
  for (const e of antes.grimorio.jugadores) {
    const ahora = jugadoresDespues.get(e[0]);
    if (ahora !== undefined && ahora !== jugador(e)) return 'un jugador';
  }
  return null;
}
