import type { Ajustes } from '../../models/partida/Configuracion';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { DifusionSala } from './DifusionSala';
import type { MotorNarradorVirtual } from './MotorNarradorVirtual';
import { VERSION_PARTIDA_GUARDADA, type DependenciasSala, type PartidaGuardada } from './puertos';
import { ReservasSala } from './ReservasSala';

/** Cuánto se espera tras un cambio para guardar la partida en curso (los que llegan mientras, van juntos). */
export const ESPERA_GUARDAR_MS = 1000;

/** Lo que hace falta para guardar una sala: cuál es, dónde se guarda y lo que se guarda de ella. */
export interface PiezasGuardado {
  nombre: string;
  deps: Pick<DependenciasSala, 'partidaEnCurso'>;
  juego: SalaDeJuego;
  narrador: MotorNarradorVirtual;
  difusion: DifusionSala;
}

/** Lo guardado de esa sala, si lo hay y es de esta versión. */
async function leerGuardada({ nombre, deps }: PiezasGuardado): Promise<PartidaGuardada | null> {
  const leida = await deps.partidaEnCurso?.leer(nombre).catch((err) => {
    console.error('[SALA] No se ha podido leer la partida en curso:', err);
    return null;
  });
  if (!leida || leida.version === VERSION_PARTIDA_GUARDADA) return (leida?.datos as PartidaGuardada | undefined) ?? null;
  console.warn(`[SALA] La partida en curso guardada es de otra versión (${leida.version}): se descarta.`);
  return null;
}

/** Los ajustes guardados. La skin era un número cuando las skins estaban en la base de datos: esa ya no vale. */
function ajustesDe({ ajustes }: PartidaGuardada): Ajustes {
  const skin: unknown = ajustes.skin;
  return { ...ajustes, skin: typeof skin === 'string' ? skin : null };
}

/**
 * La partida en curso de una sala, guardada para recuperarla tras un reinicio del
 * servidor (clase común a los servicios de la sala; ver PartidaGuardada): se guarda
 * al rato de cada cambio y, al arrancar, se recupera. Cada cuenta vuelve a su sitio
 * al entrar (ver ReservasSala).
 */
export class GuardadoSala {
  private readonly reservas: ReservasSala;
  /** Lo que se está guardando (en orden), y si hay un guardado esperando. */
  private guardando: Promise<void> = Promise.resolve();
  private pendiente = false;

  constructor(private readonly piezas: PiezasGuardado) {
    this.reservas = new ReservasSala(piezas.juego);
  }

  /**
   * Recupera la sala guardada antes de un reinicio: la plaza con sus asientos, la
   * partida y su diario, los ajustes y el narrador virtual, que retoma su etapa. Lo
   * que se puede deshacer empieza de cero. Si lo guardado es de otra versión, se
   * descarta. Devuelve si se ha recuperado.
   */
  async recuperar(): Promise<boolean> {
    const guardada = await leerGuardada(this.piezas);
    if (!guardada) return false;
    this.restaurar(guardada);
    this.reservas.apuntar(guardada);
    if (guardada.narradorVirtual) await this.piezas.narrador.retomar(guardada.narradorVirtual);
    this.piezas.difusion.guionAlDia();
    return this.recuperada();
  }

  private recuperada(): true {
    const { momento, numero } = this.piezas.juego.partida.fases.actual();
    console.log(`[SALA] ${this.piezas.nombre}: recuperada la partida en curso (${momento} ${numero}).`);
    return true;
  }

  /** La plaza, la partida con su diario y los ajustes, como estaban. */
  private restaurar(guardada: PartidaGuardada): void {
    const { sala, partida } = this.piezas.juego;
    sala.plaza.rehacerPlaza(guardada.asientos.map((a) => a.id));
    // El diario antes que la partida: la partida recuerda cuánto había apuntado
    partida.registro.cargar(guardada.diario);
    partida.memoria.restaurar(guardada.partida);
    partida.configuracion.cambiar(ajustesDe(guardada));
    partida.configuracion.permitirPrivados(guardada.privados);
  }

  /** Guarda ya la partida en curso (sin esperar a ESPERA_GUARDAR_MS): al apagar el servidor, y en los tests. */
  async guardarAhora(): Promise<void> {
    const { nombre, deps, difusion } = this.piezas;
    const destino = deps.partidaEnCurso;
    if (!destino || difusion.estaCerrada()) return;
    const datos = this.guardable();
    const guardar = () => destino.guardar(nombre, { version: VERSION_PARTIDA_GUARDADA, datos });
    this.guardando = this.guardando.then(guardar).catch((err) => console.error('[SALA] No se ha podido guardar la partida en curso:', err));
    await this.guardando;
  }

  /** Tras un cambio, se guarda al rato (los cambios que lleguen mientras, juntos). */
  guardarPronto(): void {
    if (!this.piezas.deps.partidaEnCurso || this.pendiente) return;
    this.pendiente = true;
    setTimeout(() => {
      this.pendiente = false;
      void this.guardarAhora();
    }, ESPERA_GUARDAR_MS);
  }

  /** Lo que se estuviera guardando ya está guardado. */
  async terminado(): Promise<void> {
    await this.guardando;
  }

  /** Recuperada la sala, quien entra con su cuenta vuelve a su asiento o a narrar; con todos sentados, el narrador virtual sigue. */
  volverASuSitio(participanteId: string): void {
    const { juego, narrador } = this.piezas;
    narrador.alConectar(participanteId, juego.sala.participantes.cuentaDe(participanteId));
    if (this.reservas.volver(participanteId)) void narrador.reanudar();
  }

  /** La sala para guardarla (ver PartidaGuardada). */
  private guardable(): PartidaGuardada {
    const { partida } = this.piezas.juego;
    const { registro, configuracion } = partida;
    const deLaPartida = { partida: partida.memoria.instantanea(), diario: registro.exportar(), ajustes: configuracion.actual(), privados: configuracion.privadosPermitidos() };
    return { ...this.quienEstaba(), ...deLaPartida, narradorVirtual: this.piezas.narrador.guardable() };
  }

  /** De cada asiento, la cuenta de quien se sienta o, si aún no ha vuelto tras un reinicio, la de quien lo tenía; y quién narra. */
  private quienEstaba(): Pick<PartidaGuardada, 'asientos' | 'narradores'> {
    const { sala } = this.piezas.juego;
    const cuentaDe = (id: string | null) => sala.participantes.cuentaDe(id);
    const asientos = sala.plaza.asientos().map((a) => ({ id: a.id, userId: cuentaDe(a.participanteId) ?? this.reservas.deAsiento(a.id) }));
    const narran = sala.participantes.papeles.narradores().flatMap((p) => (p.persona.tipo === 'virtual' ? [] : (cuentaDe(p.id) ?? [])));
    return { asientos, narradores: [...new Set([...narran, ...this.reservas.narradores()])] };
  }
}
