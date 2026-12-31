import { leerConfigSalas, type ConfigSalas } from '../../config/salas';
import type { SalaResumenDto } from '../../dto/sala/SalaResumenDto';
import type { ISalaRepository } from '../../interfaces/repositories/sala/ISalaRepository';
import { motivoNombreInvalido } from '../../models/salas/nombreDeSala';
import { SalasModel } from '../../models/salas/SalasModel';
import { SalaRepository } from '../../repositories/sqlite/sala/SalaRepository';

/** No se puede crear esa sala (el mensaje es para quien lo intenta): el nombre no vale, o no cabe. */
export class SalasError extends Error {
  constructor(
    readonly motivo: 'invalido' | 'ocupado',
    mensaje: string,
  ) {
    super(mensaje);
    this.name = 'SalasError';
  }
}

/** Lo que hace falta de una sala de juego para tenerla abierta (lo cumple SalaCompartida). */
export interface SalaAbierta {
  /** Recién creada: lo que trae de entrada (la skin de temporada, si toca). */
  estrenar(): Promise<void>;
  /** Recupera su partida en curso, si la guardó antes de un reinicio. */
  recuperar(): Promise<boolean>;
  guardarAhora(): Promise<void>;
  cerrar(): Promise<void>;
  /** Lo que se ve de ella en la lista de salas. */
  resumen(): SalaResumenDto;
  /** Desde cuándo no hay nadie conectado (ms), o null si hay alguien. */
  vaciaDesde(): number | null;
}

/**
 * Las salas de juego abiertas, cada una con su nombre (el de su enlace). Se crean
 * a mano, sobreviven a un reinicio del servidor y se cierran solas cuando llevan un
 * rato sin nadie. `abrir` monta una sala con ese nombre.
 */
export class SalasService<S extends SalaAbierta> {
  private readonly abiertas = new Map<string, S>();
  private readonly salas: SalasModel;

  constructor(
    private readonly abrir: (nombre: string) => S,
    repositorio: ISalaRepository = new SalaRepository(),
    private readonly config: ConfigSalas = leerConfigSalas(),
  ) {
    this.salas = new SalasModel(repositorio);
  }

  /** La sala con ese nombre, si está abierta. */
  buscar(nombre: unknown): S | undefined {
    return typeof nombre === 'string' ? this.abiertas.get(nombre) : undefined;
  }

  /** Lo que se ve de cada sala en la lista, la más antigua primero. */
  resumenes(): SalaResumenDto[] {
    return [...this.abiertas.values()].map((sala) => sala.resumen());
  }

  /** Crea una sala con ese nombre (ver nombreDeSala). Si no puede, lanza un SalasError. */
  async crear(nombre: unknown, creadaPor: string): Promise<SalaResumenDto> {
    const valido = this.nombreLibre(nombre);
    const sala = this.abrir(valido);
    // Abierta ya, antes de apuntarla: dos que piden el mismo nombre a la vez no la crean dos veces
    this.abiertas.set(valido, sala);
    await this.salas.apuntar(valido, creadaPor).catch((err) => this.deshacer(valido, err));
    await sala.estrenar();
    return sala.resumen();
  }

  /** No se ha podido apuntar la sala: no se queda abierta. */
  private deshacer(nombre: string, err: unknown): never {
    this.abiertas.delete(nombre);
    throw err;
  }

  /** El nombre, si vale y cabe otra sala; si no, lanza por qué no. */
  private nombreLibre(nombre: unknown): string {
    const motivo = motivoNombreInvalido(nombre);
    if (motivo) throw new SalasError('invalido', motivo);
    if (this.abiertas.has(nombre as string)) throw new SalasError('ocupado', 'Ya hay una sala con ese nombre.');
    if (this.abiertas.size >= this.config.maximo) {
      throw new SalasError('ocupado', `Ya hay ${this.config.maximo} salas abiertas, que son las que caben. Entra en una o espera a que se vacíe alguna.`);
    }
    return nombre as string;
  }

  /** Al arrancar: vuelve a abrir las salas que había, cada una con su partida en curso. */
  async recuperarTodas(): Promise<void> {
    for (const { nombre } of await this.salas.apuntadas()) {
      const sala = this.abrir(nombre);
      this.abiertas.set(nombre, sala);
      await sala.recuperar();
    }
  }

  /** Al apagar: lo último que haya cambiado en cada sala no se pierde. */
  async guardarTodas(): Promise<void> {
    await Promise.all([...this.abiertas.values()].map((sala) => sala.guardarAhora()));
  }

  /** Cierra las salas que llevan demasiado sin nadie conectado: su nombre queda libre. */
  async limpiarVacias(ahora = Date.now()): Promise<void> {
    for (const [nombre, sala] of [...this.abiertas]) {
      const desde = sala.vaciaDesde();
      if (desde !== null && ahora - desde >= this.config.vaciaMs) await this.cerrar(nombre, sala);
    }
  }

  private async cerrar(nombre: string, sala: S): Promise<void> {
    this.abiertas.delete(nombre);
    await sala.cerrar();
    await this.salas.borrar(nombre);
    console.log(`[SALAS] ${nombre}: cerrada (llevaba demasiado sin nadie).`);
  }
}
