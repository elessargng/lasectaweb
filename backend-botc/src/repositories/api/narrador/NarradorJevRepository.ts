import { baseJev, type ConfigJev } from '../../../config/jev';
import type { INarradorIARepository } from '../../../interfaces/repositories/narrador/INarradorIARepository';
import type { PreguntaElegirDto } from '../../../dto/narrador/PreguntaElegirDto';
import type { PreguntaSiONoDto } from '../../../dto/narrador/PreguntaSiONoDto';

/** Lo que espera una respuesta del modelo (ms). */
export const TOPE_JEV_MS = 15_000;

/** Una pregunta al modelo JEV: elegir una de las opciones (`choice`) o sí o no (`noul`). */
type PreguntaJev =
  | { type: 'choice'; instructions: string; criteria: Record<string, string> }
  | { type: 'noul'; instructions: string; criteria: { true: string; false: string } };

/** Lo que contesta a una pregunta: la opción (con lo seguro que está) o la probabilidad de sí. */
type RespuestaJev = { type: 'choice'; choice: string; confidence?: number } | { type: 'noul'; noul: number };

/** Un error de la API en palabras para el usuario. */
export class ErrorJev extends Error {}

const NO_SE_ENTIENDE = 'El modelo ha contestado algo que no se entiende.';

/** Lo que explica la API en un error (`detail`: un texto o una lista con `msg`). */
function detalle(cuerpo: unknown): string | null {
  const d = (cuerpo as { detail?: unknown } | null)?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d)) return d.map((x) => (x as { msg?: string }).msg).filter(Boolean).join('; ') || null;
  return null;
}

/** El error de una respuesta con error, o null si no lo es. */
function errorDe(res: Response, cuerpo: unknown): ErrorJev | null {
  if (res.status === 401 || res.status === 403) return new ErrorJev('La key no es válida.');
  if (res.status === 404) return new ErrorJev('No se encuentra la API en ese endpoint (404): revisa la dirección.');
  if (!res.ok) return new ErrorJev(`El modelo ha contestado con un error (${res.status})${detalle(cuerpo) ? `: ${detalle(cuerpo)}` : ''}.`);
  return null;
}

/** La llamada, que se aborta si no contesta a tiempo; si falla, un ErrorJev que dice por qué. */
async function conTope<T>(llamada: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const abortar = new AbortController();
  const tope = setTimeout(() => abortar.abort(), TOPE_JEV_MS);
  const fallo = (e: Error): never => {
    throw new ErrorJev(abortar.signal.aborted ? 'El modelo no ha contestado a tiempo.' : `No se puede llegar al modelo: ${e.message}`);
  };
  return llamada(abortar.signal).catch(fallo).finally(() => clearTimeout(tope));
}

/**
 * El modelo JEV de TypeSafe por su API (docs.typesafe.ai/api): `POST /v1/systemone`
 * con `{ model, state, questions }` y la key como Bearer; responde `{ answers }`
 * con lo de cada pregunta. Cada llamada tiene un tope de tiempo: si no contesta
 * a tiempo, falla (quien la usa reintenta o decide de otra forma).
 */
export class NarradorJevRepository implements INarradorIARepository {
  constructor(
    private readonly config: ConfigJev,
    private readonly hacerFetch: typeof fetch = fetch,
  ) {}

  async elegir({ contexto, instrucciones, opciones }: PreguntaElegirDto): Promise<string> {
    const r = await this.preguntar(contexto, { type: 'choice', instructions: instrucciones, criteria: opciones });
    if (r?.type !== 'choice' || typeof r.choice !== 'string') throw new ErrorJev(NO_SE_ENTIENDE);
    return r.choice;
  }

  async siONo({ contexto, instrucciones, si, no }: PreguntaSiONoDto): Promise<number> {
    const r = await this.preguntar(contexto, { type: 'noul', instructions: instrucciones, criteria: { true: si, false: no } });
    if (r?.type !== 'noul' || typeof r.noul !== 'number') throw new ErrorJev(NO_SE_ENTIENDE);
    return r.noul;
  }

  /** Que responde de verdad: una pregunta mínima de sí o no. */
  async comprobar(): Promise<string | null> {
    try {
      await this.siONo({ contexto: 'Comprobación de La Secta: ¿respondes?', instrucciones: 'Contesta que sí.', si: 'Sí', no: 'No' });
      return null;
    } catch (e) {
      return e instanceof ErrorJev ? e.message : 'No se ha podido comprobar el modelo.';
    }
  }

  /** Una sola pregunta (`decision`): lo que contesta a ella. */
  private async preguntar(state: unknown, pregunta: PreguntaJev): Promise<RespuestaJev | undefined> {
    const res = await conTope((signal) => this.hacerFetch(`${baseJev(this.config.endpoint)}/v1/systemone`, this.peticion(state, pregunta, signal)));
    const cuerpo: unknown = await res.json().catch(() => null);
    const error = errorDe(res, cuerpo);
    if (error) throw error;
    const answers = (cuerpo as { answers?: unknown } | null)?.answers;
    if (!answers || typeof answers !== 'object') throw new ErrorJev(NO_SE_ENTIENDE);
    return (answers as Record<string, RespuestaJev>).decision;
  }

  private peticion(state: unknown, pregunta: PreguntaJev, signal: AbortSignal): RequestInit {
    return {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.config.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.config.modelo, state, questions: { decision: pregunta } }),
      signal,
    };
  }
}
