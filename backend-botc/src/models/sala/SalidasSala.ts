import type { EntradasSala } from './EntradasSala';
import { SALA_GRACIA_MS } from './participante';

/** Un narrador ha sacado a alguien de la sala (con su recuerdo, ver Participantes.recuerdoDe). */
export type OyenteExpulsion = (participanteId: string, recuerdo: string) => void;

/** Quién sale de la sala: porque se va, porque se le corta la conexión y no vuelve, o porque lo saca un narrador. */
export class SalidasSala {
  private readonly oyentes: OyenteExpulsion[] = [];

  constructor(private readonly entradas: EntradasSala) {}

  /** Se apunta a las expulsiones (ver expulsar). */
  alExpulsar(oyente: OyenteExpulsion): void {
    this.oyentes.push(oyente);
  }

  /** Se va a propósito: sale de la sala sin esperar. */
  salir(clave: string, socketId: string): void {
    if (this.entradas.de(clave)?.socketId === socketId) this.entradas.quitar(clave);
  }

  /** Se cortó la conexión: se le guarda el sitio un rato y luego `alExpulsar`. */
  desconectar(clave: string, socketId: string, alExpulsar: () => void): void {
    const entrada = this.entradas.de(clave);
    if (!entrada || entrada.socketId !== socketId) return;
    entrada.socketId = null;
    entrada.expulsion = setTimeout(() => {
      this.entradas.quitar(clave);
      alExpulsar();
    }, SALA_GRACIA_MS);
  }

  /**
   * Saca a alguien de la sala (lo expulsa un narrador). Devuelve su conexión
   * activa, si la tiene, para cerrarla.
   */
  expulsar(id: string): string | null {
    const encontrada = this.entradas.conClave().find(([, e]) => e.participante.id === id);
    if (!encontrada) return null;
    const [clave, entrada] = encontrada;
    this.entradas.quitar(clave);
    for (const oyente of this.oyentes) oyente(id, entrada.recuerdo);
    return entrada.socketId;
  }

  /**
   * Un narrador saca de la sala a un jugador o visitante (a otro narrador, no: se le
   * quita el papel). La conexión que tenga, para cerrarla; o el error.
   */
  expulsarDeLaSala(id: string): { error: string } | { conexion: string | null } {
    const elegido = this.entradas.participante(id);
    if (!elegido) return { error: 'Esa persona ya no está en la sala.' };
    if (elegido.rol === 'narrador') return { error: 'Para quitar a un narrador, usa «Expulsar narrador».' };
    return { conexion: this.expulsar(elegido.id) };
  }
}
