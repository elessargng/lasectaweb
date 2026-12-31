import { randomUUID } from 'crypto';
import type { Alineamiento } from './alineamiento';
import { esIdentidad, esRecordatorioDeIdentidad, identidadDe, jugadorDe, SIN_ASIENTO, TIPOS_EN_FICHA, type EntornoGrimorio } from './entornoGrimorio';
import type { Jugador } from './Jugador';

/** El alineamiento de cada tipo de personaje (los viajeros no tienen uno propio). */
const ALINEAMIENTO_DE_TIPO: Record<string, Alineamiento> = { townsfolk: 'bueno', outsider: 'bueno', minion: 'malvado', demon: 'malvado' };

/**
 * El personaje y el alineamiento de la ficha de cada jugador. Lo que pone el narrador
 * a mano (elegirPersonaje, elegirAlineamiento) se comprueba; lo que hacen las reglas, no.
 */
export class FichasGrimorio {
  constructor(private readonly entorno: EntornoGrimorio) {}

  /**
   * El alineamiento de una ficha: el que haya puesto el narrador o, si no, el del
   * tipo de quien es de verdad (aldeanos y forasteros, buenos; esbirros y
   * demonios, malvados). Un viajero sin alineamiento puesto: null.
   */
  alineamiento(ficha: Pick<Jugador, 'alineamiento' | 'personaje' | 'recordatorios'>): Alineamiento | null {
    if (ficha.alineamiento) return ficha.alineamiento;
    const id = identidadDe(ficha);
    const tipo = id ? this.entorno.personaje(id)?.tipo : undefined;
    return (tipo && ALINEAMIENTO_DE_TIPO[tipo]) || null;
  }

  /** Pone un personaje al jugador de un asiento (o se lo quita, con null). El alineamiento vuelve a ser el de su tipo. */
  cambiarPersonaje(jugadorId: string, personaje: string | null): void {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return;
    Object.assign(jugador, { personaje, alineamiento: null });
    this.identidadAutomatica(jugador);
    this.entorno.anotar({ tipo: 'personaje', asiento: this.entorno.asientoDiario(jugadorId), personaje });
  }

  /**
   * Un reparto nuevo: el personaje que le toca, con el alineamiento de su tipo. Quién
   * era cada uno (los «Is The …» del reparto anterior) ya no vale.
   */
  repartir(jugadorId: string, personaje: string | null): void {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (jugador) jugador.recordatorios = jugador.recordatorios.filter((r) => !esIdentidad(r));
    this.cambiarPersonaje(jugadorId, personaje);
  }

  /**
   * Al poner un viajero que lleva su propio «Is The …» (el Aprendiz), se le pone
   * solo: luego el narrador le cambia la ficha por la habilidad que gana y sigue
   * sabiéndose quién es.
   */
  private identidadAutomatica(jugador: Jugador): void {
    const p = jugador.personaje ? this.entorno.personaje(jugador.personaje) : undefined;
    const indice = p?.tipo === 'traveller' ? p.recordatorios.findIndex(esRecordatorioDeIdentidad) : -1;
    if (!p || indice < 0) return;
    const { recordatorios } = jugador;
    if (recordatorios.some((r) => r.personaje === p.id && r.indice === indice)) return;
    recordatorios.push({ id: randomUUID(), personaje: p.id, indice, texto: p.recordatorios[indice] });
  }

  /**
   * Intercambia el personaje y el alineamiento de dos jugadores (con el Gardener, el
   * narrador decide quién tiene qué). Lo demás (muerte, calavera, recordatorios) se queda.
   */
  intercambiarFichas(desdeId: string, hastaId: string): string | null {
    const [desde, hasta] = [desdeId, hastaId].map((id) => jugadorDe(this.entorno, id));
    if (!desde || !hasta) return SIN_ASIENTO;
    if (desde === hasta) return 'Elige otra ficha.';
    [desde.personaje, hasta.personaje] = [hasta.personaje, desde.personaje];
    [desde.alineamiento, hasta.alineamiento] = [hasta.alineamiento, desde.alineamiento];
    for (const j of [desde, hasta]) this.apuntarFicha(j);
    return null;
  }

  /** Apunta en el diario el personaje de una ficha y, si lo tiene puesto, su alineamiento. */
  private apuntarFicha(j: Jugador): void {
    const asiento = this.entorno.asientoDiario(j.id);
    this.entorno.anotar({ tipo: 'personaje', asiento, personaje: j.personaje });
    if (j.alineamiento) this.entorno.anotar({ tipo: 'alineamiento', asiento, alineamiento: j.alineamiento });
  }

  /** El narrador pone en una ficha un personaje del guion que pueda ir en ella (ver TIPOS_EN_FICHA), o se lo quita con null. Devuelve el error, si lo hay. */
  elegirPersonaje(jugadorId: string, personajeId: string | null): string | null {
    if (!jugadorDe(this.entorno, jugadorId)) return SIN_ASIENTO;
    const personaje = personajeId === null ? null : this.entorno.personaje(personajeId);
    if (personaje === undefined) return 'Ese personaje no está en el guion.';
    if (personaje && !TIPOS_EN_FICHA.includes(personaje.tipo)) return 'Ese personaje no puede ir en una ficha.';
    this.cambiarPersonaje(jugadorId, personajeId);
    return null;
  }

  /** Cambia el alineamiento de una ficha que tiene personaje. Devuelve el error, si lo hay. */
  elegirAlineamiento(jugadorId: string, alineamiento: Alineamiento): string | null {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return SIN_ASIENTO;
    if (!jugador.personaje) return 'Esa ficha no tiene personaje.';
    this.cambiarAlineamiento(jugadorId, alineamiento);
    return null;
  }

  /** Cambia el alineamiento del jugador de un asiento. */
  cambiarAlineamiento(jugadorId: string, alineamiento: Alineamiento): void {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return;
    jugador.alineamiento = alineamiento;
    this.entorno.anotar({ tipo: 'alineamiento', asiento: this.entorno.asientoDiario(jugadorId), alineamiento });
  }
}
