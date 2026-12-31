import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { type UsoParticipantes, PERMISOS } from '../../models/sala/usos/participantes';

/**
 * Los casos de uso de quién narra en la sala: hacerse narrador o dejarlo, nombrar
 * o quitar a otro, y pedir serlo cuando ya hay uno. Las reglas están en
 * models/sala (PapelesSala, SolicitudesNarrador). Si cambia, avisa para que la
 * sala se mande a todos.
 */
export class NarradoresService {
  private readonly usos: UsosSala<UsoParticipantes>;
  private readonly juego: SalaDeJuego;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.juego = sala.juego;
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  hacerseNarrador(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:hacerseNarrador', () => {
      this.participantes().papeles.cambiarRol(yoId, 'narrador');
      return null;
    });
  }

  /** Con narrador en la sala, alguien pide serlo también (los narradores lo aceptan o lo rechazan). */
  solicitarNarrador(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:solicitarNarrador', () => {
      this.participantes().solicitudes.pedir(yoId);
      return null;
    });
  }

  /** Un narrador responde a quien ha pedido ser narrador. */
  responderNarrador(yoId: string, participanteId: string, aceptar: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:responderNarrador', () => this.participantes().solicitudes.responder(participanteId, aceptar));
  }

  dejarDeNarrar(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:dejarDeNarrar', () => {
      this.participantes().papeles.cambiarRol(yoId, 'visitante');
      return null;
    });
  }

  /** Un narrador hace narrador a otro (visitante o jugador). */
  nombrarNarrador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:nombrarNarrador', () => this.participantes().papeles.nombrarNarrador(participanteId));
  }

  /** Un narrador quita el papel a otro narrador (pasa a visitante). */
  quitarNarrador(yoId: string, participanteId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'sala:quitarNarrador', () => this.participantes().papeles.quitarNarrador(yoId, participanteId));
  }

  private participantes() {
    return this.juego.sala.participantes;
  }
}
