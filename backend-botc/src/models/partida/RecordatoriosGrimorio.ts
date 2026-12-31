import { randomUUID } from 'crypto';
import { jugadorDe, MAX_RECORDATORIOS, SIN_ASIENTO, type EntornoGrimorio } from './entornoGrimorio';
import type { Jugador } from './Jugador';
import { ICONOS_RECORDATORIO_TEXTO, RECORDATORIO_TEXTO, SALA_RECORDATORIO_TEXTO_MAX, type Recordatorio } from './recordatorio';

const ERROR_DEMASIADOS = `Una ficha no puede llevar más de ${MAX_RECORDATORIOS} recordatorios.`;

/** Un recordatorio puesto: en qué jugador y cuál. */
interface Puesto {
  jugadorId: string;
  recordatorioId: string;
}

/** Por qué no vale ese texto (ya limpio) para un recordatorio con texto propio, o null. */
function textoNoVale(limpio: string): string | null {
  if (!limpio) return 'Escribe el texto del recordatorio.';
  const largo = [...limpio].length > SALA_RECORDATORIO_TEXTO_MAX;
  return largo ? `El recordatorio puede tener como mucho ${SALA_RECORDATORIO_TEXTO_MAX} caracteres.` : null;
}

/**
 * Las fichas recordatorio que van junto a cada jugador. Lo que pone el narrador a
 * mano (elegirRecordatorio, escribirRecordatorio) se comprueba contra el guion; lo
 * que ponen las reglas, no.
 */
export class RecordatoriosGrimorio {
  constructor(private readonly entorno: EntornoGrimorio) {}

  /** Pone una ficha recordatorio junto al jugador de un asiento (y lo apunta en el diario). */
  ponerRecordatorio(jugadorId: string, recordatorio: Omit<Recordatorio, 'id'>): void {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return;
    jugador.recordatorios.push({ id: randomUUID(), ...recordatorio });
    this.apuntar(jugadorId, recordatorio, false);
  }

  /** Quita una ficha recordatorio. */
  quitarRecordatorio(jugadorId: string, recordatorioId: string): void {
    const jugador = jugadorDe(this.entorno, jugadorId);
    const quitado = jugador?.recordatorios.find((r) => r.id === recordatorioId);
    if (!jugador || !quitado) return;
    jugador.recordatorios = jugador.recordatorios.filter((r) => r !== quitado);
    this.apuntar(jugadorId, quitado, true);
  }

  private apuntar(jugadorId: string, { personaje, texto }: Omit<Recordatorio, 'id'>, quitado: boolean): void {
    this.entorno.anotar({ tipo: 'recordatorio', asiento: this.entorno.asientoDiario(jugadorId), personaje, texto, quitado });
  }

  /** Quita de toda la plaza los recordatorios de ese personaje con ese índice. */
  quitarDeTodas(personaje: string, indice: number): void {
    for (const { jugadorId, recordatorioId } of this.puestos(personaje, new Set([indice]))) this.quitarRecordatorio(jugadorId, recordatorioId);
  }

  /** Los recordatorios de ese personaje con alguno de esos índices que hay puestos en la plaza. */
  private puestos(personajeId: string, indices: Set<number>): Puesto[] {
    const suyos = (j: Jugador) => j.recordatorios.filter((r) => r.personaje === personajeId && indices.has(r.indice));
    return this.entorno.jugadores().flatMap((j) => suyos(j).map((r) => ({ jugadorId: j.id, recordatorioId: r.id })));
  }

  /**
   * Cada recordatorio de un personaje es único: el que hay que quitar al poner
   * otro igual en un asiento. Si el personaje tiene varios con el mismo texto,
   * solo cuando ya están todos en la plaza. Antes uno de otro asiento que uno de
   * este. null: no hay que quitar ninguno.
   */
  recordatorioQueSobra(jugadorId: string, personajeId: string, indice: number): Puesto | null {
    const textos = this.entorno.personaje(personajeId)?.recordatorios ?? [];
    if (textos[indice] === undefined) return null;
    const iguales = new Set(textos.flatMap((t, i) => (t === textos[indice] ? [i] : [])));
    const puestos = this.puestos(personajeId, iguales);
    if (puestos.length < iguales.size) return null;
    return puestos.find((p) => p.jugadorId !== jugadorId) ?? puestos[0];
  }

  /**
   * El narrador pone junto a una ficha uno de los recordatorios de un personaje del
   * guion (esté en juego o no). Cada uno es único: si ya estaba puesto, se quita
   * el de antes (ver recordatorioQueSobra). Devuelve el error, si lo hay.
   */
  elegirRecordatorio(jugadorId: string, personajeId: string, indice: number): string | null {
    const jugador = jugadorDe(this.entorno, jugadorId);
    const personaje = this.entorno.personaje(personajeId);
    if (!jugador) return SIN_ASIENTO;
    if (!personaje) return 'Ese personaje no está en el guion.';
    const texto = Number.isInteger(indice) ? personaje.recordatorios[indice] : undefined;
    if (texto === undefined) return 'Ese recordatorio no existe.';
    return this.cambiarPor(jugador, { personaje: personaje.id, indice, texto });
  }

  /** Pone ese recordatorio en la ficha, quitando el igual que sobre. Si en la ficha no caben más, el error. */
  private cambiarPor(jugador: Jugador, recordatorio: Omit<Recordatorio, 'id'>): string | null {
    const sobra = this.recordatorioQueSobra(jugador.id, recordatorio.personaje, recordatorio.indice);
    if (jugador.recordatorios.length >= MAX_RECORDATORIOS && sobra?.jugadorId !== jugador.id) return ERROR_DEMASIADOS;
    if (sobra) this.quitarRecordatorio(sobra.jugadorId, sobra.recordatorioId);
    this.ponerRecordatorio(jugador.id, recordatorio);
    return null;
  }

  /**
   * El narrador pone un recordatorio con texto propio (sin personaje): corto, porque
   * va en redondo en una ficha pequeña, y con un icono si quiere (ver
   * iconoDeRecordatorio). Devuelve el error, si lo hay.
   */
  escribirRecordatorio(jugadorId: string, texto: string, icono: unknown): string | null {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return SIN_ASIENTO;
    const limpio = texto.replace(/\s+/g, ' ').trim();
    const conIcono = this.iconoDeRecordatorio(icono);
    const error = textoNoVale(limpio) ?? (jugador.recordatorios.length >= MAX_RECORDATORIOS ? ERROR_DEMASIADOS : null);
    if (error || conIcono === undefined) return error ?? 'Ese icono no está en el guion.';
    this.ponerRecordatorio(jugadorId, { personaje: RECORDATORIO_TEXTO, indice: -1, texto: limpio, ...(conIcono ? { icono: conIcono } : {}) });
    return null;
  }

  /**
   * El icono de un recordatorio con texto propio: uno de los fijos o un personaje del
   * guion. Sin icono, null (el de por defecto); undefined si no vale.
   */
  iconoDeRecordatorio(icono: unknown): string | null | undefined {
    if (icono === undefined || icono === null) return null;
    if (typeof icono !== 'string') return undefined;
    return ICONOS_RECORDATORIO_TEXTO.includes(icono) || this.entorno.personaje(icono) ? icono : undefined;
  }
}
