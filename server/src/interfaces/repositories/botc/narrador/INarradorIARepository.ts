import type { PreguntaElegirDto } from '../../../../dto/botc/narrador/PreguntaElegirDto';
import type { PreguntaSiONoDto } from '../../../../dto/botc/narrador/PreguntaSiONoDto';

/** Un modelo de IA con el que puede decidir Jarvis (hoy, JEV: ver NarradorJevRepository). */
export interface INarradorIARepository {
  /** La clave de la opción que elige. */
  elegir(pregunta: PreguntaElegirDto): Promise<string>;
  /** La probabilidad de «sí» (de 0 a 1). */
  siONo(pregunta: PreguntaSiONoDto): Promise<number>;
  /** Que responde de verdad: el error en palabras, o null si responde. */
  comprobar(): Promise<string | null>;
}
