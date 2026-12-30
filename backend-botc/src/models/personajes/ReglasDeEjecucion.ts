import type { Jugador } from '../partida/Jugador';
import type { AlNominar, ContextoReglas, RegistroAlNominar, ReglaPersonaje } from './ReglaPersonaje';

/** Un recordatorio que hay que poner al ejecutar (o al nominar): de qué personaje y con qué texto. */
export interface RecordatorioAlEjecutar {
  personaje: string;
  texto: string;
  unico: boolean;
}

/** Lo que pasa al nominar, entre todas las reglas; o lo que hay que preguntar antes al narrador. */
export type EfectosAlNominar = { recordatorios: RecordatorioAlEjecutar[]; ejecutaAlNominador: boolean } | { pregunta: 'comoAldeano' };

/** Lo que ha contestado la regla de un personaje al nominar. */
interface Respuesta {
  personaje: string;
  respuesta: AlNominar;
}

/** Lo que pasa con esas respuestas: la primera pregunta que haya o, si no hay, los efectos de todas juntos. */
function juntar(respuestas: Respuesta[]): EfectosAlNominar {
  const efectos = [];
  for (const { personaje, respuesta } of respuestas) {
    if ('pregunta' in respuesta) return respuesta;
    efectos.push({ personaje, ...respuesta });
  }
  const recordatorios = efectos.flatMap((e) => (e.recordatorio ? [{ personaje: e.personaje, ...e.recordatorio }] : []));
  return { recordatorios, ejecutaAlNominador: efectos.some((e) => e.ejecutaAlNominador) };
}

/** Lo que dicen las reglas de los personajes al nominar y al ejecutar. */
export class ReglasDeEjecucion {
  constructor(
    private readonly ctx: ContextoReglas,
    private readonly reglas: readonly ReglaPersonaje[],
  ) {}

  /**
   * Al nominar: los recordatorios que se ponen solos en la ficha del nominado, en
   * orden, y si el nominador se ejecuta al momento; o, si alguna regla necesita
   * saber cómo registra el nominador, la pregunta (ver ReglaPersonaje.alNominar).
   */
  alNominar(nominador: Jugador, nominado: Jugador, registro: RegistroAlNominar = {}): EfectosAlNominar {
    return juntar(
      this.reglas.flatMap((r) => {
        const respuesta = r.alNominar?.(this.ctx, nominador, nominado, registro);
        return respuesta ? [{ personaje: r.personaje, respuesta }] : [];
      }),
    );
  }

  /** Los recordatorios que se ponen solos en la ficha del ejecutado, en orden. */
  recordatoriosAlEjecutar(ejecutado: Jugador): RecordatorioAlEjecutar[] {
    return this.reglas.flatMap((r) => {
      const recordatorio = r.alEjecutar?.(this.ctx, ejecutado);
      return recordatorio ? [{ personaje: r.personaje, ...recordatorio }] : [];
    });
  }

  /** Tras ejecutar, anochece (salvo que una regla lo impida). */
  anocheceTrasEjecutar(): boolean {
    return !this.reglas.some((r) => r.impideAnochecer?.(this.ctx));
  }
}
