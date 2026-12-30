import type { Bolsa } from '../../models/partida/Bolsa';
import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaDeUsos } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import type { ResultadoBolsaAlAzarDto } from '../../dto/sala/ResultadoBolsaAlAzarDto';
import { USOS_BOLSA, type UsoBolsa, PERMISOS } from '../../models/sala/usos/bolsa';

/**
 * Los casos de uso de la bolsa de la sala: quién puede hacer qué, se lo pide a la
 * bolsa de la partida (models/partida/Bolsa, donde están las reglas) y, si cambia,
 * avisa para que la sala se mande a todos.
 */
export class BolsaService {
  private readonly usos: UsosSala<UsoBolsa>;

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

  /** Lo que puede hacer ahora con la bolsa (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_BOLSA);
  }

  /** Mete en la bolsa un personaje del guion, o lo saca si ya estaba. */
  meter(yoId: string, personajeId: string): ResultadoUso {
    return this.hacer(yoId, 'bolsa:meter', (bolsa) => bolsa.meterOSacar(personajeId));
  }

  /** Cuántas fichas de un personaje hay en la bolsa (0 lo saca). */
  cantidad(yoId: string, personajeId: string, cantidad: number): ResultadoUso {
    return this.hacer(yoId, 'bolsa:cantidad', (bolsa) => bolsa.ponerEnBolsa(personajeId, cantidad));
  }

  /** Vacía la bolsa (también los viajeros). */
  vaciar(yoId: string): ResultadoUso {
    return this.hacer(yoId, 'bolsa:vaciar', (bolsa) => {
      bolsa.vaciar();
      return null;
    });
  }

  /** Llena la bolsa con estos personajes (el narrador virtual, con los que ha elegido). */
  llenar(yoId: string, personajes: readonly string[]): ResultadoUso {
    return this.hacer(yoId, 'bolsa:llenar', (bolsa) => bolsa.llenar(personajes));
  }

  /** Llena la bolsa al azar con los personajes del guion. */
  llenarAlAzar(yoId: string): ResultadoBolsaAlAzarDto {
    let sorteo: { fuera: { personaje: string; falta: string }[]; escasos: string[] } = { fuera: [], escasos: [] };
    const hecho = this.hacer(yoId, 'bolsa:llenarAlAzar', (bolsa) => {
      const r = bolsa.llenarAlAzar();
      if ('error' in r) return r.error;
      sorteo = { fuera: r.fuera.map(({ personaje, falta }) => ({ personaje: personaje.id, falta })), escasos: r.escasos };
      return null;
    });
    return hecho.ok ? { ok: true, ...sorteo } : hecho;
  }

  /** Da por bueno el reparto aunque no cuadre (su firma), o deja de darlo (null). */
  aceptarReparto(yoId: string, firma: string | null): ResultadoUso {
    return this.hacer(yoId, 'bolsa:aceptarReparto', (bolsa) => {
      bolsa.aceptarSetup(firma);
      return null;
    });
  }

  /** Con la bolsa de la partida. */
  private hacer(yoId: string, uso: UsoBolsa, accion: (bolsa: Bolsa) => string | null): ResultadoUso {
    return this.usos.hacer(yoId, uso, () => accion(this.juego.partida.bolsa));
  }
}
