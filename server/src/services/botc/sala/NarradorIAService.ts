import type { ModeloNarrador } from '../../../models/botc/narradorVirtual/puertos';
import { NarradorIAModel } from '../../../models/botc/narradorVirtual/NarradorIAModel';
import type { INarradorIARepository } from '../../../interfaces/repositories/botc/narrador/INarradorIARepository';

/**
 * El narrador de IA (Jarvis) habla con su modelo siempre por aquí, sea cual sea
 * (ver INarradorIARepository): cada pregunta y lo que contesta quedan en el log
 * del servidor. Antes de usarlo, se comprueba que responde (ver `para`).
 */
export class NarradorIAService implements ModeloNarrador {
  private readonly modelo: NarradorIAModel;

  constructor(
    repositorio: INarradorIARepository,
    /** Dónde se apunta cada pregunta y su respuesta (el log del servidor). */
    private readonly apuntar: (texto: string) => void = (texto) => console.log(texto),
  ) {
    this.modelo = new NarradorIAModel(repositorio);
  }

  /** El servicio con ese modelo, si responde; o por qué no se puede usar. */
  static async para(repositorio: INarradorIARepository | null, apuntar?: (texto: string) => void): Promise<NarradorIAService | string> {
    if (!repositorio) return 'Jarvis no está disponible en este servidor.';
    const servicio = new NarradorIAService(repositorio, apuntar);
    const error = await servicio.modelo.comprobar();
    return error ? `El modelo de Jarvis no responde: ${error}` : servicio;
  }

  async elegir(contexto: unknown, instrucciones: string, opciones: Record<string, string>): Promise<string> {
    return this.preguntar('elegir', { contexto, instrucciones, opciones }, () => this.modelo.elegir(contexto, instrucciones, opciones));
  }

  async siONo(contexto: unknown, instrucciones: string, si: string, no: string): Promise<number> {
    return this.preguntar('sí o no', { contexto, instrucciones, si, no }, () => this.modelo.siONo(contexto, instrucciones, si, no));
  }

  /** Le pregunta al modelo y apunta lo que se manda y lo que contesta (si falla, lo apunta ConRespaldo). */
  private async preguntar<R>(que: string, peticion: object, hacer: () => Promise<R>): Promise<R> {
    this.apuntar(`[JARVIS] Petición (${que}):\n${JSON.stringify(peticion, null, 2)}`);
    const respuesta = await hacer();
    this.apuntar(`[JARVIS] Respuesta (${que}): ${JSON.stringify(respuesta)}`);
    return respuesta;
  }
}
