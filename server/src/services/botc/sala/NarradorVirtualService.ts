import { GUION_DE_LA_SALA, NARRADORES_VIRTUALES, type EtapaNarradorVirtual, type GuionNarrable, type IdNarradorVirtual } from '../../../models/botc/narradorVirtual/narradores';
import type { GuionResuelto } from '../../../models/botc/catalogo/GuionResuelto';
import { desconocidos, jugadoresDelGuion, noSabeNarrar } from '../../../models/botc/narradorVirtual/guionNarrable';
import type { ServicioGuiones } from './puertos';
import { opcionesNarradorVirtual, type OpcionesNarradorVirtual } from '../../../models/botc/narradorVirtual/NarradorVirtual';
import { noPuedeNominar, nominoHoy } from '../../../models/botc/narradorVirtual/dia/reglasDia';
import type { Participante } from '../../../models/botc/sala/Participantes';
import type { SalaDeJuego } from '../../../models/botc/SalaDeJuego';
import { UsosSala, type Permiso, type ResultadoUso } from './UsosSala';
import type { EstrategiaNarrador } from '../../../models/botc/narradorVirtual/estrategias/EstrategiaNarrador';
import { TontoYTu } from '../../../models/botc/narradorVirtual/estrategias/TontoYTu';
import { EsperandoJugadores } from '../../../models/botc/narradorVirtual/etapas/EsperandoJugadores';
import { Noche } from '../../../models/botc/narradorVirtual/etapas/Noche';
import { Nominaciones, Privados, PuestaEnComun } from '../../../models/botc/narradorVirtual/etapas/Dia';
import { decisionesDe, type AccionJugador, type ContextoEtapa, type Etapa } from '../../../models/botc/narradorVirtual/etapas/Etapa';
import { DECLARACIONES_DIA } from '../../../models/botc/personajes';
import { noPuedeDeclarar } from '../../../models/botc/personajes/DeclaracionDia';
import { comprobarFinal, esDemonio } from '../../../models/botc/narradorVirtual/final/comprobarFinal';
import { Revelando } from '../../../models/botc/narradorVirtual/etapas/Revelando';
import { Violinista } from '../../../models/botc/narradorVirtual/etapas/Violinista';
import { FRASES } from '../../../models/botc/narradorVirtual/frases';
import { prepararPartida, type FueraDeLaBolsa } from '../../../models/botc/narradorVirtual/preparacion';
import type { Azar, BolsasRecientes, ModelosNarrador, Narrador, Temporizador, Voz } from '../../../models/botc/narradorVirtual/puertos';
import { ConRespaldo } from '../../../models/botc/narradorVirtual/estrategias/ConRespaldo';
import { Jarvis } from '../../../models/botc/narradorVirtual/estrategias/Jarvis';

/** Lo que se puede pedir al narrador virtual (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_NARRADOR_VIRTUAL = [
  'narradorVirtual:anadir',
  'narradorVirtual:quitar',
  'narradorVirtual:nominar',
  'narradorVirtual:defensa',
  'narradorVirtual:voto',
  'narradorVirtual:listo',
  'narradorVirtual:seguirNominando',
  'narradorVirtual:terminarReloj',
] as const;
type UsoNarradorVirtual = (typeof USOS_NARRADOR_VIRTUAL)[number];

/** El uso de cada declaración del día (ver models/botc/personajes): `declarar:<id>`. */
const usoDeDeclarar = (id: string) => `declarar:${id}`;

/** El turno de la nominación del narrador virtual en el que está el de ese jugador (quien nomina o el nominado). */
const enSuTurno = (juego: SalaDeJuego, yo: Participante, turno: 'acusacion' | 'defensa') => {
  const { partida, narrador } = juego;
  const n = partida.nominaciones.nominacion();
  const mio = partida.jugadorDe(yo.id)?.id;
  return narrador.actual()?.turno === turno && !!n && !!mio && (turno === 'acusacion' ? n.desde : n.hasta) === mio;
};

/** Quién puede pedir cada cosa al narrador virtual y, si no, por qué (también cada declaración del día). */
const PERMISOS: Record<string, Permiso> = {
  // En lugar de hacerse narrador; solo con cuenta: los invitados, no
  'narradorVirtual:anadir': ({ sala }, yo) => {
    if (sala.participantes.hayNarrador() || yo.rol === 'narrador') return 'La sala ya tiene narrador.';
    return yo.persona.tipo === 'usuario' ? null : 'Para añadir un narrador virtual necesitas una cuenta.';
  },
  // Solo quien lo añadió, con el reloj de los privados o de la puesta en común en marcha
  'narradorVirtual:terminarReloj': ({ narrador, partida }, yo) => {
    const actual = narrador.actual();
    if (!actual || actual.creador !== yo.id) return 'Solo quien añadió al narrador virtual puede terminar su reloj.';
    const conReloj = (actual.etapa === 'privados' || actual.etapa === 'puestaEnComun') && partida.reloj.relojEnMarcha();
    return conReloj ? null : 'Ahora no hay ningún reloj que terminar.';
  },
  // Solo quien lo añadió
  'narradorVirtual:quitar': ({ narrador }, yo) => {
    if (!narrador.actual()) return 'La sala no tiene narrador virtual.';
    return narrador.actual()?.creador === yo.id ? null : 'Solo quien añadió al narrador virtual puede quitarlo.';
  },
  // De día, un jugador vivo nomina a otro (una vez al día, y a cada uno se le nomina una vez)
  'narradorVirtual:nominar': (juego, yo) => noPuedeNominar(juego, yo),
  // Quien nomina termina su acusación: le toca hablar al nominado
  'narradorVirtual:defensa': (juego, yo) => (enSuTurno(juego, yo, 'acusacion') ? null : 'Ahora no te toca acusar.'),
  // El nominado termina su defensa: empieza la votación
  'narradorVirtual:voto': (juego, yo) => (enSuTurno(juego, yo, 'defensa') ? null : 'Ahora no te toca defenderte.'),
  // Listo para pasar a la noche; en medio de una nominación, no: se decide al acabarla
  'narradorVirtual:listo': ({ partida, narrador }, yo) =>
    narrador.actual()?.etapa === 'nominaciones' &&
    !partida.nominaciones.nominacion() &&
    !!partida.jugadorDe(yo.id) &&
    !narrador.actual()!.listos.includes(yo.id)
      ? null
      : 'Ahora no hay que decir si estás listo.',
  // Ya no está listo: quiere seguir nominando (quien ya ha nominado hoy, no)
  'narradorVirtual:seguirNominando': (juego, yo) => {
    const { partida, narrador } = juego;
    const jugador = partida.jugadorDe(yo.id);
    const puede =
      narrador.actual()?.etapa === 'nominaciones' &&
      !partida.nominaciones.nominacion() &&
      !!jugador &&
      !jugador.muerto &&
      narrador.actual()!.listos.includes(yo.id) &&
      !nominoHoy(juego, jugador.id);
    return puede ? null : 'Ahora no puedes dejar de estar listo.';
  },
  // Las declaraciones del día: sus permisos son los suyos (ver noPuedeDeclarar)
  ...Object.fromEntries(DECLARACIONES_DIA.map((d) => [usoDeDeclarar(d.id), ((juego, yo) => noPuedeDeclarar(d, juego, yo)) as Permiso])),
};

/** El uso de lo que pide un jugador en su turno del día. */
const USO_DE_TURNO: Record<AccionJugador, UsoNarradorVirtual> = {
  nominar: 'narradorVirtual:nominar',
  defensa: 'narradorVirtual:defensa',
  voto: 'narradorVirtual:voto',
  listo: 'narradorVirtual:listo',
  seguirNominando: 'narradorVirtual:seguirNominando',
};

/** Lo que espera a que alguien ocupe el asiento de quien se ha ido en plena partida (ms); si no, el Violinista. */
export const ESPERA_ABANDONO_MS = 120_000;

/** Las etapas con la partida en marcha (en las que irse de un asiento la deja coja). */
const EN_PARTIDA = ['noche', 'privados', 'puestaEnComun', 'nominaciones'];

/**
 * El narrador virtual de la sala (servicio de aplicación): lo añade y lo quita, y
 * lleva la partida pasando por sus etapas (patrón Estado). Actúa como un narrador
 * más: todo lo que hace va por los servicios de la sala (`Narrador`), con sus
 * mismas reglas y permisos. Cada vez que cambia la sala (`alCambiarSala`), la etapa en curso
 * mira si le toca hacer algo. Sin nadie en la sala, se va solo.
 */
export class NarradorVirtualService {
  private readonly usos: UsosSala<string>;
  private etapa: Etapa | null = null;
  private estrategia: EstrategiaNarrador | null = null;
  /** Lo que salió pero no va en la bolsa (el Borracho, y qué cree ser): se pone la primera noche. */
  private fuera: FueraDeLaBolsa[] = [];
  /** Retomado tras un reinicio: la cuenta de quien lo añadió, hasta que vuelve a entrar (ver alConectar). */
  private creadorPendiente: string | null = null;
  /** Retomado tras un reinicio: la etapa que sigue cuando vuelvan los jugadores (ver reanudar). */
  private pendiente: { etapa: Etapa | null } | null = null;
  /** Contando una declaración pública (con sus pausas): hasta que acaba, no se hace otra. */
  private contando = false;
  /** Revisando la sala ahora; `otraVez`: ha vuelto a cambiar mientras tanto. */
  private revisando = false;
  private otraVez = false;
  /** Los asientos que se han quedado libres en plena partida, con cómo dejar de esperar a que se ocupen. */
  private vacios = new Map<string, () => void>();

  constructor(
    private readonly juego: SalaDeJuego,
    /** La plaza del narrador virtual con ese participante. */
    private readonly plazaDe: (participanteId: string) => Narrador,
    private readonly voz: Voz,
    private readonly temporizador: Temporizador,
    /** Manda la sala a todos (lo que cambia el propio narrador virtual sin pasar por una acción: su etapa). */
    private readonly difundir: () => void,
    private readonly azar: Azar,
    /** Los guiones predeterminados, para elegir uno que sepa narrar. */
    private readonly guiones: Pick<ServicioGuiones, 'predeterminados' | 'guionPredeterminado'>,
    /** Para Jarvis (sin esto, no se puede añadir). */
    private readonly modelos: ModelosNarrador | null = null,
    /** Las bolsas de las últimas partidas de quien lo añade (sin esto, no se tienen en cuenta). */
    private readonly bolsas: BolsasRecientes | null = null,
  ) {
    this.usos = new UsosSala(juego, PERMISOS, difundir);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Lo que puede pedir ahora al narrador virtual (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, [...USOS_NARRADOR_VIRTUAL, ...DECLARACIONES_DIA.map((d) => usoDeDeclarar(d.id))]);
  }

  /** Las declaraciones del día que se pueden hacer (sus ids: ver models/botc/personajes). */
  declaraciones(): string[] {
    return DECLARACIONES_DIA.map((d) => d.id);
  }

  /**
   * Los guiones que puede llevar (quien puede añadirlo): los predeterminados y el de
   * la sala (GUION_DE_LA_SALA), si conoce todos sus personajes, con cuántos jugadores
   * se llena su bolsa (ver guionNarrable).
   */
  async guionesNarrables(yoId: string): Promise<{ ok: true; valor: GuionNarrable[] } | { ok: false; error: string }> {
    return this.usos.consultar(yoId, 'narradorVirtual:anadir', async () => {
      const deLaSala = this.juego.partida.guion.actual();
      const candidatos: { id: string; nombre: string; guion: GuionResuelto | null }[] = [
        ...(deLaSala ? [{ id: GUION_DE_LA_SALA, nombre: deLaSala.nombre, guion: deLaSala }] : []),
        ...(await Promise.all(
          this.guiones.predeterminados().map(async ({ id, nombre }) => ({ id, nombre, guion: await this.guiones.guionPredeterminado(id).catch(() => null) })),
        )),
      ];
      return candidatos.flatMap(({ id, nombre, guion }) => {
        if (!guion || desconocidos(guion.personajes).length > 0) return [];
        const jugadores = jugadoresDelGuion(guion.personajes);
        return jugadores.length > 0 ? [{ id, nombre, jugadores }] : [];
      });
    });
  }

  /**
   * En lugar de hacerse narrador, añade un narrador virtual que lleva la partida
   * solo: el narrador, el guion (un predeterminado o el de la sala, que sepa
   * narrar con esos jugadores: ver guionNarrable) y los jugadores (ver opcionesNarradorVirtual).
   */
  async anadir(yoId: string, pedido: { narrador: string; guion: string; jugadores: number }): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'narradorVirtual:anadir', async () => {
      const opciones = opcionesNarradorVirtual(pedido);
      if ('error' in opciones) return opciones.error;
      const guion = await this.guionPedido(opciones.guion);
      if (typeof guion === 'string') return guion;
      return noSabeNarrar(guion, opciones.jugadores) ?? this.empezar(yoId, opciones);
    });
  }

  /** El guion que se pide: el de la sala o un predeterminado; o el error. */
  private async guionPedido(id: string): Promise<GuionResuelto | string> {
    if (id === GUION_DE_LA_SALA) return this.juego.partida.guion.actual() ?? 'La sala aún no tiene guion.';
    if (!this.guiones.predeterminados().some((g) => g.id === id)) return 'Ese guion no existe.';
    return this.guiones.guionPredeterminado(id).catch(() => 'No se ha podido cargar ese guion.');
  }

  /** Quien lo añadió acaba ya su reloj (ver Etapa.terminarReloj): suena el gong y sigue la partida. */
  async terminarReloj(yoId: string): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'narradorVirtual:terminarReloj', async () =>
      this.etapa?.terminarReloj ? this.etapa.terminarReloj(this.contexto()) : 'Ahora no hay ningún reloj que terminar.',
    );
  }

  /** Quita el narrador virtual: solo quien lo añadió. */
  quitarPor(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'narradorVirtual:quitar', () => {
      this.quitar();
      return null;
    });
  }

  /** Un jugador le pide algo en su turno del día (nominar: datos { jugadorId } del nominado). */
  async turno(yoId: string, accion: AccionJugador, datos?: unknown): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, USO_DE_TURNO[accion], () => this.alPedir(yoId, accion, datos));
  }

  /** Un jugador hace una declaración del día (ver models/botc/personajes): lo que se le contesta, o el error. */
  async declarar(yoId: string, id: string, datos: unknown): Promise<ResultadoUso> {
    if (!DECLARACIONES_DIA.some((d) => d.id === id)) return { ok: false, error: 'Esa declaración no existe.' };
    return this.usos.hacerAsincrono(yoId, usoDeDeclarar(id), async () => {
      const r = await this.hacerDeclaracion(yoId, id, datos);
      if ('error' in r) return r.error;
      return r.valor === undefined ? null : { valor: r.valor };
    });
  }

  /** Lo añade (preparando la partida) en nombre de `creador`. Devuelve el error, si lo hay. */
  private async empezar(creador: string, { narrador, guion, jugadores }: OpcionesNarradorVirtual): Promise<string | null> {
    const { sala, partida } = this.juego;
    const datos = NARRADORES_VIRTUALES.find((n) => n.id === narrador)!;
    const libre = () => {
      if (sala.participantes.hayNarrador()) return 'La sala ya tiene narrador.';
      const sentados = partida.plaza().filter((a) => a.participanteId).length;
      return sentados > jugadores ? `Ya hay ${sentados} jugadores sentados: elige al menos ${sentados}.` : null;
    };
    const ocupada = libre();
    if (ocupada) return ocupada;
    const estrategia = narrador === 'jarvis' ? await this.estrategiaJarvis(creador) : new TontoYTu(this.azar);
    if (typeof estrategia === 'string') return estrategia;
    // Mientras se comprobaba el modelo, puede haber cambiado la sala
    const ocupadaYa = libre();
    if (ocupadaYa) return ocupadaYa;

    const participante = this.juego.narrador.anadir({ id: narrador, creador, guion, jugadores }, datos.nombre, datos.avatar);
    this.estrategia = estrategia;
    // Si no se pueden leer o apuntar las recientes, la partida sigue igual
    const recientes = (await this.bolsas?.de(creador).catch(() => null)) ?? [];
    const preparada = await prepararPartida(this.juego, this.plazaDe(participante), (d) => this.contextoDecisiones().decidir(d), {
      guion,
      jugadores,
      azar: this.azar,
      recientes,
    });
    if ('error' in preparada) {
      this.quitar();
      return preparada.error;
    }
    this.fuera = preparada.fuera;
    void this.bolsas?.apuntar(creador, [...preparada.personajes, ...preparada.fuera.map((f) => f.personaje)]).catch(() => undefined);
    // Saluda al llegar (lo oyen y lo ven todos al pasar a esperar jugadores)
    this.contexto().decir(FRASES.saludo(this.azar));
    await this.pasarA(new EsperandoJugadores());
    return null;
  }

  /**
   * Jarvis, con el modelo de quien lo añade (comprobado ahora) y «Tonto y tú» de
   * respaldo; si deja de responder del todo, se va y sigue «Tonto y tú». O el error.
   */
  private async estrategiaJarvis(creador: string): Promise<EstrategiaNarrador | string> {
    if (!this.modelos) return 'Jarvis no está disponible en este servidor.';
    const modelo = await this.modelos.modeloDe(creador);
    return typeof modelo === 'string' ? modelo : this.conRespaldo(modelo);
  }

  /** Jarvis con ese modelo y «Tonto y tú» de respaldo. */
  private conRespaldo(modelo: Exclude<Awaited<ReturnType<ModelosNarrador['modeloDe']>>, string>): EstrategiaNarrador {
    const respaldo = new TontoYTu(this.azar);
    return new ConRespaldo(new Jarvis(modelo), respaldo, this.temporizador, () => this.jarvisSeVa(respaldo));
  }

  /** Lo que hace falta para retomarlo tras un reinicio (ver retomar), o null si no hay narrador virtual. */
  guardable(): NarradorVirtualGuardado | null {
    const n = this.juego.narrador.actual();
    if (!n) return null;
    const creador = this.juego.sala.participantes.cuentaDe(n.creador) ?? this.creadorPendiente;
    return { id: n.id, creador, guion: n.guion, jugadores: n.jugadores, etapa: n.etapa, fuera: structuredClone(this.fuera) };
  }

  /**
   * Tras un reinicio, vuelve el narrador virtual que llevaba la partida (ya
   * recuperada) y retoma la etapa en que estaba: la noche, sin repetir lo hecho (la
   * noche guiada va en la partida); la parte del día, desde el principio de su reloj.
   * Revelando el grimorio, ya no hace nada (la revelación va en la partida). Jarvis,
   * con el modelo de la cuenta de quien lo añadió; si no puede, «Tonto y tú». Quien
   * lo añadió vuelve a poder quitarlo al entrar con su cuenta (ver alConectar).
   * No sigue hasta que vuelven los jugadores (ver reanudar), como mucho
   * ESPERA_ABANDONO_MS: si no, decidiría por ellos como si sus asientos estuvieran libres.
   */
  async retomar(g: NarradorVirtualGuardado): Promise<void> {
    const modelo = g.id === 'jarvis' && g.creador && this.modelos?.modeloDeCuenta ? await this.modelos.modeloDeCuenta(g.creador) : null;
    const id: IdNarradorVirtual = modelo && typeof modelo !== 'string' ? g.id : 'tontoYTu';
    const datos = NARRADORES_VIRTUALES.find((n) => n.id === id)!;
    this.juego.narrador.anadir({ id, creador: '', guion: g.guion, jugadores: g.jugadores }, datos.nombre, datos.avatar);
    this.estrategia = modelo && typeof modelo !== 'string' ? this.conRespaldo(modelo) : new TontoYTu(this.azar);
    this.fuera = g.fuera;
    this.creadorPendiente = g.creador;
    this.pendiente = { etapa: this.etapaRetomada(g.etapa) };
    this.juego.narrador.actualizar({ etapa: g.etapa });
    this.temporizador.programar(ESPERA_ABANDONO_MS, () => void this.reanudar());
  }

  /** Retomado tras un reinicio, sigue con su etapa: han vuelto los jugadores (o se ha acabado la espera). */
  async reanudar(): Promise<void> {
    const pendiente = this.pendiente;
    this.pendiente = null;
    if (pendiente?.etapa && this.juego.narrador.actual()) await this.pasarA(pendiente.etapa);
  }

  /** Alguien entra con su cuenta: si es quien añadió al narrador virtual (antes de un reinicio), vuelve a serlo. */
  alConectar(participanteId: string, cuenta: string | null): void {
    if (!cuenta || cuenta !== this.creadorPendiente) return;
    this.creadorPendiente = null;
    this.juego.narrador.cambiarCreador(participanteId);
  }

  /** La etapa con la que se retoma (ver retomar), o null si no hay que hacer nada. */
  private etapaRetomada(etapa: EtapaNarradorVirtual): Etapa | null {
    switch (etapa) {
      case 'esperandoJugadores':
        return new EsperandoJugadores();
      case 'noche':
        return new Noche(true);
      case 'privados':
        return new Privados();
      case 'puestaEnComun':
        return new PuestaEnComun();
      case 'nominaciones':
        return new Nominaciones();
      case 'violinista':
        return new Violinista();
      case 'revelando':
        return null;
    }
  }

  /** Jarvis no consigue hablar con su modelo: lo dice y sigue la partida «Tonto y tú». */
  private jarvisSeVa(tonto: EstrategiaNarrador): void {
    const { narrador } = this.juego;
    if (!narrador.actual()) return;
    this.estrategia = tonto;
    const tontoYTu = NARRADORES_VIRTUALES.find((n) => n.id === 'tontoYTu')!;
    narrador.relevar('tontoYTu', tontoYTu.nombre, tontoYTu.avatar);
    this.contexto().decir(FRASES.jarvisSeVa());
    this.difundir();
  }

  quitar(): void {
    const { narrador } = this.juego;
    for (const cancelar of this.vacios.values()) cancelar();
    this.vacios.clear();
    this.pendiente = null;
    this.etapa?.alSalir?.();
    this.etapa = null;
    this.estrategia = null;
    this.fuera = [];
    narrador.quitar();
  }

  private async alPedir(jugador: string, accion: AccionJugador, datos: unknown): Promise<string | null> {
    if (!this.etapa || !this.juego.narrador.actual()) return 'La sala no tiene narrador virtual.';
    return this.etapa.alPedir ? this.etapa.alPedir(this.contexto(), jugador, accion, datos) : 'Ahora no es el momento.';
  }

  private async hacerDeclaracion(jugador: string, id: string, datos: unknown): Promise<{ error: string } | { valor?: string }> {
    const { narrador } = this.juego;
    const declaracion = DECLARACIONES_DIA.find((d) => d.id === id);
    if (!declaracion) return { error: 'Esa declaración no existe.' };
    if (!this.etapa || !narrador.actual()) return { error: 'La sala no tiene narrador virtual.' };
    if (declaracion.publica && this.contando) return { error: 'Espera a que el narrador termine de contar lo anterior.' };
    const r = await declaracion.declarar(this.contexto(), jugador, datos);
    if ('error' in r) return r;
    if (r.contar) {
      // Se cuenta con pausas (sin hacer esperar a quien lo pide); si se acaba la partida, se revela
      this.contando = true;
      void r
        .contar()
        .then(async (ganador) => {
          if (ganador && narrador.actual()) await this.pasarA(new Revelando(ganador));
        })
        .finally(() => (this.contando = false));
    }
    return r.valor === undefined ? {} : { valor: r.valor };
  }

  /** Lo que salió pero no va en la bolsa (ver `prepararPartida`). */
  fueraDeLaBolsa(): FueraDeLaBolsa[] {
    return [...this.fuera];
  }

  /**
   * La sala ha cambiado: la etapa en curso mira si le toca algo. No se mete en
   * medio de otra revisión: si cambia mientras revisa, vuelve a mirar al acabar.
   */
  alCambiarSala(): void {
    const { narrador } = this.juego;
    if (!narrador.actual()) return;
    if (this.revisando) {
      this.otraVez = true;
      return;
    }
    this.temporizador.programar(0, () => void this.revisar());
  }

  private async revisar(): Promise<void> {
    const { sala, narrador } = this.juego;
    if (this.revisando) return;
    this.revisando = true;
    try {
      do {
        this.otraVez = false;
        if (!narrador.actual()) return;
        // Retomado tras un reinicio, espera a que vuelvan los jugadores
        if (this.pendiente) return;
        // Sin nadie en la sala (solo él), se va
        if (!sala.participantes.participantes().some((p) => p.persona.tipo !== 'virtual')) {
          this.quitar();
          return;
        }
        this.vigilarAsientos();
        await this.concederGrimorios();
        await this.etapa?.alCambiar?.(this.contexto());
      } while (this.otraVez);
    } finally {
      this.revisando = false;
    }
  }

  /** A los visitantes que piden ver el grimorio, se lo concede (como haría un narrador). */
  private async concederGrimorios(): Promise<void> {
    const { sala, partida } = this.juego;
    const narrador = this.juego.narrador.actual();
    if (!narrador) return;
    for (const p of sala.participantes.participantes()) {
      if (p.rol === 'visitante' && partida.acceso.de(p.id) === 'solicitado') {
        await this.plazaDe(narrador.participante).accesoGrimorio(p.id, true);
      }
    }
  }

  /**
   * En plena partida, un asiento que se queda libre (su jugador se ha ido): se
   * espera un rato a que alguien lo ocupe; si no, se acaba con el Violinista o, si
   * quien se fue era el demonio, gana el bando bueno.
   */
  private vigilarAsientos(): void {
    const { partida } = this.juego;
    const enPartida = !!this.etapa && EN_PARTIDA.includes(this.etapa.id);
    const jugadores = partida.plaza();
    for (const [id, cancelar] of this.vacios) {
      if (!enPartida || jugadores.find((a) => a.id === id)?.participanteId !== null) {
        cancelar();
        this.vacios.delete(id);
      }
    }
    if (!enPartida) return;
    for (const a of jugadores) {
      if (a.participanteId || this.vacios.has(a.id)) continue;
      this.vacios.set(
        a.id,
        this.temporizador.programar(ESPERA_ABANDONO_MS, () => {
          this.vacios.delete(a.id);
          void this.abandonado(a.id);
        }),
      );
    }
  }

  private async abandonado(jugadorId: string): Promise<void> {
    const { partida } = this.juego;
    const jugador = partida.plaza().find((a) => a.id === jugadorId);
    if (!jugador || jugador.participanteId || !this.etapa || !EN_PARTIDA.includes(this.etapa.id)) return;
    if (esDemonio(this.juego, jugador) && !jugador.muerto) {
      await this.pasarA(new Revelando('bueno'));
      return;
    }
    await this.pasarA(new Violinista());
  }

  private contexto(): ContextoEtapa {
    const narrador = this.juego.narrador.actual();
    if (!narrador || !this.estrategia) throw new Error('No hay narrador virtual.');
    return {
      juego: this.juego,
      plaza: this.plazaDe(narrador.participante),
      ...this.contextoDecisiones(),
      azar: this.azar,
      temporizador: this.temporizador,
      decir: (texto) => {
        this.juego.narrador.actualizar({ frase: texto });
        this.voz.decir(texto);
      },
      pasarA: (etapa) => this.pasarA(etapa),
      fueraDeLaBolsa: () => this.fueraDeLaBolsa(),
    };
  }

  /** Las decisiones con la estrategia de ahora (si se cambia a media partida, la nueva). */
  private contextoDecisiones() {
    return decisionesDe(this.juego, () => this.estrategia ?? new TontoYTu(this.azar));
  }

  private async pasarA(etapa: Etapa): Promise<void> {
    const { narrador } = this.juego;
    this.etapa?.alSalir?.();
    this.etapa = etapa;
    narrador.actualizar({ etapa: etapa.id });
    this.difundir();
    await etapa.alEntrar?.(this.contexto());
    // Por si ya le toca algo (la plaza ya estaba llena)
    this.alCambiarSala();
  }
}

/** Lo que se guarda del narrador virtual para retomarlo tras un reinicio (ver NarradorVirtualService.retomar). */
export interface NarradorVirtualGuardado {
  id: IdNarradorVirtual;
  /** La cuenta de quien lo añadió (null: un invitado, que no podrá quitarlo). */
  creador: string | null;
  guion: string;
  jugadores: number;
  etapa: EtapaNarradorVirtual;
  fuera: FueraDeLaBolsa[];
}
