import { PERMISOS, type UsoGrimorio } from '../../models/sala/usos/grimorio';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaDeUsos } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';

/**
 * Los casos de uso de lo que el narrador apunta en su grimorio junto a las fichas:
 * los recordatorios y las notas (las reglas, en models/partida/Grimorio). Si cambia,
 * avisa para que la sala se mande a todos. Las fichas, en GrimorioService.
 */
export class ApuntesGrimorioService {
  private readonly usos: UsosSala<UsoGrimorio>;
  private readonly juego: SalaDeJuego;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaDeUsos) {
    this.juego = sala.juego;
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Pone junto a una ficha uno de los recordatorios de un personaje del guion (cada uno, único). */
  recordatorio(yoId: string, jugadorId: string, personajeId: string, indice: number): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:recordatorio', () => this.grimorio().recordatorios.elegirRecordatorio(jugadorId, personajeId, indice));
  }

  /** Pone un recordatorio con texto propio (y, si quiere, un icono del guion). */
  recordatorioTexto(yoId: string, jugadorId: string, texto: string, icono: unknown): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:recordatorioTexto', () => this.grimorio().recordatorios.escribirRecordatorio(jugadorId, texto, icono));
  }

  quitarRecordatorio(yoId: string, jugadorId: string, recordatorioId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:quitarRecordatorio', () => {
      this.grimorio().recordatorios.quitarRecordatorio(jugadorId, recordatorioId);
      return null;
    });
  }

  /** Escribe la nota de un asiento (sustituye la que hubiera). */
  nota(yoId: string, jugadorId: string, texto: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:nota', () => this.grimorio().notas.escribir(jugadorId, texto));
  }

  borrarNota(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:borrarNota', () => {
      this.grimorio().notas.escribir(jugadorId, null);
      return null;
    });
  }

  private grimorio() {
    return this.juego.partida.grimorio;
  }
}
