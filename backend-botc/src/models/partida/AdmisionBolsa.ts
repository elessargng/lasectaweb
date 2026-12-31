import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import { ERROR_REPETIDOS, TIPOS_REPARTO, type EntornoBolsa } from './tiposBolsa';

const cuentaParaElReparto = (tipo: string) => (TIPOS_REPARTO as readonly string[]).includes(tipo);

/** Qué puede entrar en la bolsa de una vez y qué puede ir repetido. */
export class AdmisionBolsa {
  constructor(private readonly entorno: Pick<EntornoBolsa, 'personaje' | 'popeEnJuego'>) {}

  /**
   * Si un personaje puede ir repetido en la bolsa: los repetibles («bag-duplicate»,
   * como el Village Idiot), siempre; los aldeanos y forasteros, con el Pope en juego.
   */
  puedeRepetirse(personaje: PersonajeDeGuion): boolean {
    return !!personaje.repetible || ((personaje.tipo === 'townsfolk' || personaje.tipo === 'outsider') && this.entorno.popeEnJuego());
  }

  /** Por qué no se puede llenar la bolsa con esos (tienen que ser del guion y no viajeros; repetidos, solo los que pueden), o null. */
  noCaben(personajes: readonly string[]): string | null {
    const vistos = new Set<string>();
    for (const id of personajes) {
      const personaje = this.entorno.personaje(id);
      if (!personaje || !cuentaParaElReparto(personaje.tipo)) return 'En la bolsa al azar solo van aldeanos, forasteros, esbirros y demonios del guion.';
      if (vistos.has(id) && !this.puedeRepetirse(personaje)) return ERROR_REPETIDOS;
      vistos.add(id);
    }
    return null;
  }
}
