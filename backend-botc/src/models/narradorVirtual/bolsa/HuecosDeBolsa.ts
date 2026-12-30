import type { Bolsa } from '../../partida/Bolsa';
import type { Distribucion } from '../../partida/tiposPartida';
import type { PersonajeDeGuion } from '../../catalogo/PersonajeDeGuion';
import type { Decision } from '../estrategias/EstrategiaNarrador';
import { instruccionesBolsa } from '../estrategias/instruccionesJarvis';
import type { Azar } from '../puertos';
import { ofrecer, PESO_PREFERIDO, type Conceptos } from './conceptos';

/** Con qué se elige una bolsa. */
export interface PiezasDeBolsa {
  /** Los del guion. */
  personajes: readonly PersonajeDeGuion[];
  distribucion: Distribucion;
  /** Las reglas de la bolsa de la partida: lo que toca con los ya elegidos y quién no va. */
  reglas: Pick<Bolsa['reglas'], 'ajustar' | 'noVa'>;
  decidir: <T>(decision: Decision<T>) => Promise<T>;
  azar: Azar;
  /** Las bolsas de las últimas partidas, para no repetirlas. */
  recientes?: readonly (readonly string[])[];
}

/** Los personajes de las bolsas recientes (sin el demonio, que es siempre el mismo), los más usados antes. */
function usadosRecientes(recientes: readonly (readonly string[])[], personajes: readonly PersonajeDeGuion[]): string {
  const veces = new Map<string, number>();
  for (const bolsa of recientes) for (const id of new Set(bolsa)) veces.set(id, (veces.get(id) ?? 0) + 1);
  return [...veces]
    .map(([id, n]) => ({ p: personajes.find((x) => x.id === id), n }))
    .flatMap(({ p, n }) => (p && p.tipo !== 'demon' ? [{ p, n }] : []))
    .sort((a, b) => b.n - a.n)
    .map(({ p, n }) => (n > 1 ? `${p.nombre} (${n} veces)` : p.nombre))
    .join(', ');
}

/**
 * Los huecos de la bolsa, uno a uno: cada hueco es una decisión con unas pocas
 * opciones barajadas y lo ya elegido. No hay grimorio todavía: a la estrategia se
 * le cuentan los personajes del guion y las decisiones anteriores de la bolsa.
 */
export class HuecosDeBolsa {
  readonly elegidos: PersonajeDeGuion[] = [];
  private readonly anteriores: { pregunta: string; elegido: { id: string; nombre: string; tipo: string } }[] = [];
  private readonly guion: { id: string; nombre: string; tipo: string; habilidad: string }[];
  private readonly instrucciones: string;

  constructor(private readonly piezas: PiezasDeBolsa, conceptos: Conceptos) {
    this.guion = piezas.personajes.map(({ id, nombre, tipo, habilidad }) => ({ id, nombre, tipo, habilidad }));
    this.instrucciones = instruccionesBolsa(conceptos, usadosRecientes(piezas.recientes ?? [], piezas.personajes));
  }

  /** Los que cumplen algo y aún no están elegidos. */
  libres(cumple: (p: PersonajeDeGuion) => boolean): PersonajeDeGuion[] {
    return this.piezas.personajes.filter((p) => cumple(p) && !this.elegidos.includes(p));
  }

  /** Esos candidatos o, si no queda ninguno, cualquiera libre de ese tipo. */
  oDeTipo(candidatos: PersonajeDeGuion[], tipo: string): PersonajeDeGuion[] {
    return candidatos.length ? candidatos : this.libres((p) => p.tipo === tipo);
  }

  ids(): string[] {
    return this.elegidos.map((p) => p.id);
  }

  /** Un hueco: `cual`, en palabras; los `preferidos` (los del concepto) pesan más y se marcan. Sin candidatos, null. */
  async elegir(cual: string, hueco: { tipo: string; categoria?: string }, candidatos: PersonajeDeGuion[], preferidos: readonly string[] = []): Promise<PersonajeDeGuion | null> {
    if (!candidatos.length) return null;
    const pregunta = this.pregunta(cual);
    const datos = { guion: this.guion, hueco, decisionesAnteriores: [...this.anteriores] };
    const opciones = this.opciones(candidatos, preferidos);
    const elegido = await this.piezas.decidir({ motivo: 'bolsa', pregunta, instrucciones: this.instrucciones, opciones, datos });
    this.elegidos.push(elegido);
    this.anteriores.push({ pregunta, elegido: { id: elegido.id, nombre: elegido.nombre, tipo: elegido.tipo } });
    return elegido;
  }

  private pregunta(cual: string): string {
    const ya = this.elegidos.map((p) => p.nombre).join(', ') || 'nada';
    return `La partida que vas a narrar, de ${this.piezas.distribucion.jugadores} jugadores: ${cual}. Ya en la bolsa: ${ya}.`;
  }

  private opciones(candidatos: PersonajeDeGuion[], preferidos: readonly string[]) {
    const delConcepto = (id: string) => (preferidos.includes(id) ? { rasgos: ['concepto' as const], peso: PESO_PREFERIDO } : {});
    return ofrecer(candidatos, this.piezas.azar, preferidos).map((p) => ({
      clave: p.id,
      descripcion: `${p.nombre} (${p.tipo}): ${p.habilidad}`,
      valor: p,
      ...delConcepto(p.id),
    }));
  }
}
