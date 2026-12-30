import { randomUUID } from 'crypto';
import type { Participante } from '../sala/Participantes';
import { SALA_SENALAMIENTO, type Fase } from './tiposPartida';
import type { Jugador } from './Jugador';

/**
 * Un señalamiento: unos jugadores señalan a otros. Mientras dura la cuenta atrás
 * cada uno elige (y puede cambiar); al acabar se congela.
 */
export interface Senalamiento {
  id: string;
  /** 'normal', o el de Lil' Monsta: los esbirros eligen quién lo cuida, sin cuenta atrás. */
  tipo: 'normal' | 'lilmonsta';
  /** Lo que se pide (puede ir vacío). */
  mensaje: string;
  /** Los jugadores que señalan y los que se pueden señalar (si no se eligió ninguno, todos). */
  senaladores: string[];
  objetivos: string[];
  /** De día: lo ven todos. */
  publico: boolean;
  /** Cuándo empezó y cuándo acaba la cuenta atrás (ms); fin null: sin cuenta atrás. */
  inicio: number;
  fin: number | null;
  /** Ya no se puede señalar: acabó la cuenta atrás o (Lil' Monsta) todos coinciden. */
  congelado: boolean;
  /** A quién señala cada jugador (el que señala → el señalado). */
  senales: Record<string, string>;
}

/** Lo que el señalamiento necesita saber de la sala. */
export interface EntornoSenalamiento {
  /** Los jugadores de la plaza como están ahora. */
  plaza(): readonly Jugador[];
  fase(): Fase;
  /** El asiento en el que se sienta un participante, o null. */
  jugadorDe(participanteId: string): Jugador | null;
  /** Un visitante ve el grimorio del narrador. */
  veGrimorio(participanteId: string): boolean;
  /** Despierta a un asiento (de noche, los que señalan). */
  despertar(jugadorId: string): void;
}

/** Ya no se puede señalar: lo ha congelado alguien (Lil' Monsta) o se ha acabado su cuenta atrás. */
const congelado = (s: Senalamiento) => s.congelado || (s.fin !== null && Date.now() >= s.fin);

/** Lo que se pide al empezar un señalamiento (sin `tipo`, uno normal; sin asientos, todos). */
export interface DatosSenalamiento {
  tipo?: Senalamiento['tipo'];
  mensaje: string;
  segundos: number | null;
  senaladores: readonly string[];
  objetivos: readonly string[];
}

/** Por qué no vale esa cuenta atrás (null: sin cuenta atrás), o null. */
function cuentaAtrasNoVale(segundos: number | null): string | null {
  const { minSegundos, maxSegundos } = SALA_SENALAMIENTO;
  if (segundos === null) return null;
  if (!Number.isInteger(segundos)) return 'Indica cuántos segundos dura la cuenta atrás.';
  const dura = segundos >= minSegundos && segundos <= maxSegundos;
  return dura ? null : `La cuenta atrás tiene que durar entre ${minSegundos} y ${maxSegundos} segundos.`;
}

/** Si alguno de los asientos que se piden ya no está en la plaza (`todos`), el error. */
const asientosNoValen = ({ senaladores, objetivos }: DatosSenalamiento, todos: string[]): string | null =>
  [...senaladores, ...objetivos].some((id) => !todos.includes(id)) ? 'Alguno de esos asientos ya no existe.' : null;

/** El señalamiento que empieza con esos datos (ya comprobados), en el orden de la plaza. */
function nuevoSenalamiento(datos: DatosSenalamiento, todos: string[], publico: boolean): Senalamiento {
  const deLaPlaza = (ids: readonly string[]) => (ids.length ? todos.filter((id) => ids.includes(id)) : todos);
  const inicio = Date.now();
  const tiempos = { inicio, fin: datos.segundos === null ? null : inicio + datos.segundos * 1000, congelado: false };
  const mensaje = datos.mensaje.replace(/\s+/g, ' ').trim().slice(0, SALA_SENALAMIENTO.mensajeMax);
  const quienes = { senaladores: deLaPlaza(datos.senaladores), objetivos: deLaPlaza(datos.objetivos), senales: {} };
  return { id: randomUUID(), tipo: datos.tipo ?? 'normal', mensaje, publico, ...quienes, ...tiempos };
}

/** Por qué ese jugador (el id de su asiento, si está sentado) no puede señalar a ese objetivo ahora, o null. */
function noPuedeSenalar(s: Senalamiento, jugadorId: string | undefined, objetivo: string | null): string | null {
  if (congelado(s)) return 'El señalamiento ya ha terminado.';
  if (!jugadorId || !s.senaladores.includes(jugadorId)) return 'No te toca señalar.';
  return objetivo === null || s.objetivos.includes(objetivo) ? null : 'Ese asiento no se puede señalar.';
}

/**
 * El señalamiento: el narrador pide que unos jugadores señalen a otros (con un
 * mensaje y una cuenta atrás o sin ella). De día lo ven todos; de noche, solo
 * los que señalan y quien ve el grimorio. No comprueba permisos.
 */
export class Senalamientos {
  /** El señalamiento en curso (o ya congelado), o null. */
  private actual: Senalamiento | null = null;

  constructor(private readonly entorno: EntornoSenalamiento) {}

  /** El señalamiento, o null (una copia): con la cuenta atrás acabada, congelado. */
  senalamiento(): Senalamiento | null {
    const s = this.actual;
    if (!s) return null;
    return { ...s, senaladores: [...s.senaladores], objetivos: [...s.objetivos], senales: { ...s.senales }, congelado: congelado(s) };
  }

  /** Se quita un asiento: ya no señala ni se le puede señalar. */
  alQuitarAsiento(jugadorId: string): void {
    const s = this.actual;
    if (!s) return;
    s.senaladores = s.senaladores.filter((id) => id !== jugadorId);
    s.objetivos = s.objetivos.filter((id) => id !== jugadorId);
    for (const [desde, hasta] of Object.entries(s.senales)) if (desde === jugadorId || hasta === jugadorId) delete s.senales[desde];
  }

  /**
   * Si este participante ve el señalamiento: de día, todos; de noche, los
   * narradores, los visitantes que ven el grimorio y los jugadores sentados en
   * un asiento que señala.
   */
  veSenalamiento(participante: Participante): boolean {
    const s = this.actual;
    if (!s) return false;
    if (s.publico || participante.rol === 'narrador') return true;
    if (participante.rol === 'visitante') return this.entorno.veGrimorio(participante.id);
    const jugador = this.entorno.jugadorDe(participante.id);
    return !!jugador && s.senaladores.includes(jugador.id);
  }

  /**
   * Empieza un señalamiento (sustituye al que hubiera). Sin asientos que señalan
   * o que se pueden señalar, todos. De día es público; de noche se despierta a
   * los que señalan. `segundos` null: sin cuenta atrás. Si la cuenta atrás no
   * dura lo que puede durar o algún asiento ya no está, el error.
   */
  empezar(datos: DatosSenalamiento): string | null {
    const todos = this.entorno.plaza().map((a) => a.id);
    const error = cuentaAtrasNoVale(datos.segundos) ?? asientosNoValen(datos, todos);
    if (error) return error;
    const nuevo = (this.actual = nuevoSenalamiento(datos, todos, this.entorno.fase().momento !== 'noche'));
    if (!nuevo.publico) for (const id of nuevo.senaladores) this.entorno.despertar(id);
    return null;
  }

  /** El jugador de un asiento que señala, señala a otro (null: deja de señalar). Devuelve el error, si lo hay. */
  senalar(participanteId: string, objetivo: string | null): string | null {
    const s = this.actual;
    const jugador = this.entorno.jugadorDe(participanteId);
    const error = s ? noPuedeSenalar(s, jugador?.id, objetivo) : 'No hay ningún señalamiento.';
    if (!s || !jugador || error) return error;
    if (objetivo === null) delete s.senales[jugador.id];
    else s.senales[jugador.id] = objetivo;
    return null;
  }

  /** Ya no se puede señalar (Lil' Monsta: cuando todos coinciden). */
  congelar(): void {
    if (this.actual) this.actual.congelado = true;
  }

  /** Quita el señalamiento. */
  terminar(): void {
    this.actual = null;
  }

  /** Una copia del señalamiento (o null), para volver a él (ver restaurar). */
  instantanea(): Senalamiento | null {
    return structuredClone(this.actual);
  }

  restaurar(senalamiento: Senalamiento | null): void {
    this.actual = structuredClone(senalamiento);
  }
}
