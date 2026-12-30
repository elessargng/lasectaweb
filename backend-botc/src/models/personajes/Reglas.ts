import { banshee } from './banshee';
import { burocrata } from './burocrata';
import { canibal } from './canibal';
import { carnicero } from './carnicero';
import { enterrador } from './enterrador';
import { espia } from './espia';
import { leviatan } from './leviatan';
import { virgen } from './virgen';
import { institutriz } from './institutriz';
import { ladron } from './ladron';
import { organGrinder } from './organGrinder';
import { reclusa } from './reclusa';
import {
  droison,
  type ContextoReglas,
  type CreeSerOtro,
  type Droison,
  type FinDePartida,
  type Herencia,
  type PasaASerDemonio,
  type ReglaPersonaje,
} from './ReglaPersonaje';
import type { Alineamiento } from '../partida/alineamiento';
import { santo } from './santo';
import { borracho } from './borracho';
import { envenenador } from './envenenador';
import { mujerEscarlata } from './mujerEscarlata';
import { revolucionario } from './revolucionario';
import { voudon } from './voudon';
import type { Jugador } from '../partida/Jugador';
import { percepcionReal, type Percepcion } from './Percepcion';
import { objetivoReal, type Objetivo } from './Objetivo';
import { alcalde } from './alcalde';
import { bufon } from './bufon';
import { marinero } from './marinero';
import { monje } from './monje';
import { soldado } from './soldado';
import { ReglasDeVoto } from './ReglasDeVoto';
import { ReglasDeEjecucion, type RecordatorioAlEjecutar } from './ReglasDeEjecucion';

/**
 * Las reglas de los personajes (la `regla` de cada uno), en el orden en que se consultan: el Voudon antes
 * que la Banshee (con él vivo, decide él quién vota) y las de las ejecuciones en
 * el orden en que se ponen sus recordatorios.
 */
export const REGLAS: readonly ReglaPersonaje[] = [
  voudon,
  banshee,
  burocrata,
  ladron,
  organGrinder,
  institutriz,
  virgen,
  canibal,
  enterrador,
  leviatan,
  carnicero,
  revolucionario,
  // Quién está droison
  envenenador,
  borracho,
  // Cómo registran
  reclusa,
  espia,
  // El final: el Santo antes que el Alcalde (ejecutado el Santo, gana el mal)
  santo,
  mujerEscarlata,
  // A quién le llega: se consulta de la última a la primera. Quien protege, antes
  // que quien se salva gastando su habilidad (protegido, el Bufón no la gasta) y que
  // quien desvía (protegido, no rebota)
  alcalde,
  bufon,
  marinero,
  soldado,
  monje,
].flatMap((p) => p.regla ?? []);

export type { RecordatorioAlEjecutar };

/**
 * Lo que dicen las reglas de los personajes sobre la partida tal como está. La
 * sala le pregunta y ella consulta a cada regla; no sabe de ningún personaje.
 */
export class Reglas {
  constructor(
    private readonly ctx: ContextoReglas,
    private readonly reglas: readonly ReglaPersonaje[] = REGLAS,
  ) {}

  /** Lo que dicen de las votaciones. */
  get voto(): ReglasDeVoto {
    return new ReglasDeVoto(this.ctx, this.reglas);
  }

  /** Lo que dicen de nominar y ejecutar. */
  get ejecuciones(): ReglasDeEjecucion {
    return new ReglasDeEjecucion(this.ctx, this.reglas);
  }

  /**
   * Cómo registra un jugador: lo de verdad o, si su personaje puede registrar como
   * otra cosa y está sano, lo que diga su regla. Droison, como cualquiera.
   */
  percepcion(jugador: Jugador): Percepcion {
    const base = percepcionReal(this.ctx, jugador);
    if (droison(this.ctx, jugador)) return base;
    const id = this.ctx.identidad(jugador);
    return this.reglas.reduce((p, r) => (r.personaje === id && r.alterarPercepcion ? r.alterarPercepcion(this.ctx, p) : p), base);
  }

  /** A quién le llega lo que le hacen a un jugador: a él, con lo que cambie cada regla. */
  objetivo(jugador: Jugador): Objetivo {
    return this.reglas.reduce((o, r) => r.alterarObjetivo?.(this.ctx, jugador, o) ?? o, objetivoReal(jugador));
  }

  /** Si está envenenado o borracho: lo que diga la primera regla, o null (sano). */
  droison(jugador: Jugador): Droison | null {
    for (const r of this.reglas) {
      const droison = r.droison?.(this.ctx, jugador);
      if (droison) return droison;
    }
    return null;
  }

  /** Si ese personaje no va en la bolsa y cree ser otro (el Borracho): cómo; si no, undefined. */
  creeSerOtro(personaje: string): CreeSerOtro | undefined {
    return this.reglas.find((r) => r.personaje === personaje)?.creeSerOtro;
  }

  /** Si la partida acaba por un personaje: quién gana (lo que diga la primera regla), o undefined. */
  ganador(fin: FinDePartida): Alineamiento | undefined {
    return this.finalPorPersonaje(fin)?.ganador;
  }

  /** Si la partida acaba por un personaje: quién gana y por qué personaje (el Santo ejecutado, el Alcalde), o undefined. */
  finalPorPersonaje(fin: FinDePartida): { ganador: Alineamiento; personaje: string } | undefined {
    for (const r of this.reglas) {
      const ganador = r.ganador?.(this.ctx, fin);
      if (ganador) return { ganador, personaje: r.personaje };
    }
    return undefined;
  }

  /** Es un demonio: lo es de verdad o cuenta como tal por una regla (la Mujer Escarlata que lo ha heredado). */
  esDemonio(jugador: Jugador): boolean {
    const id = this.ctx.identidad(jugador);
    return (id ? this.ctx.personaje(id)?.tipo === 'demon' : false) || this.reglas.some((r) => r.esDemonio?.(this.ctx, jugador));
  }

  /** Muerto el demonio, quién lo hereda de los `vivos`, o null. */
  heredarDemonio(vivos: readonly Jugador[]): Herencia | null {
    for (const r of this.reglas) {
      const herencia = r.heredarDemonio?.(this.ctx, vivos);
      if (herencia) return herencia;
    }
    return null;
  }

  /** Quien ha heredado el demonio, a qué pasa a ser, o null. */
  pasaASerDemonio(jugador: Jugador): PasaASerDemonio | null {
    for (const r of this.reglas) {
      const pasa = r.pasaASerDemonio?.(this.ctx, jugador);
      if (pasa) return pasa;
    }
    return null;
  }

  /** Los personajes barajados, en el orden en que se reparten (ver ReglaPersonaje.repartir). */
  repartir(jugadores: Jugador[], personajes: string[]): string[] {
    return this.reglas.reduce((lista, r) => r.repartir?.(this.ctx, jugadores, lista) ?? lista, personajes);
  }
}
