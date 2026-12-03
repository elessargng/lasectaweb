import type { INarradorIARepository } from '../../../interfaces/repositories/botc/narrador/INarradorIARepository';
import type { ModeloNarrador } from './puertos';

/** El modelo de IA con el que decide Jarvis, sea cual sea (ver INarradorIARepository). */
export class NarradorIAModel implements ModeloNarrador {
  constructor(private readonly modelo: INarradorIARepository) {}

  elegir(contexto: unknown, instrucciones: string, opciones: Record<string, string>): Promise<string> {
    return this.modelo.elegir({ contexto, instrucciones, opciones });
  }

  siONo(contexto: unknown, instrucciones: string, si: string, no: string): Promise<number> {
    return this.modelo.siONo({ contexto, instrucciones, si, no });
  }

  /** Que responde de verdad: el error en palabras, o null si responde. */
  comprobar(): Promise<string | null> {
    return this.modelo.comprobar();
  }
}
