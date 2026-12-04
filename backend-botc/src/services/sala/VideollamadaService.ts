import type { Conversaciones } from '../../models/sala/Conversaciones';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { Sala } from '../../models/sala/Sala';
import { permisosEnConversacion, permisosEnMesa, type PermisosVideo } from '../../models/sala/video';
import type { IVideollamadaRepository } from '../../interfaces/repositories/sala/IVideollamadaRepository';
import { VideollamadaModel } from '../../models/sala/VideollamadaModel';

/** No se puede entrar en esa sala de vídeo (el mensaje es para quien lo intenta). */
export class VideollamadaError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'VideollamadaError';
  }
}

export const SALA_PRINCIPAL = 'principal';
const SALA_VIDEO_PRINCIPAL = 'la-secta-mesa';
const salaDeConversacion = (id: string) => `la-secta-conversacion-${id}`;

/** Un pase para el navegador: a qué servidor conectarse y con qué token. */
export interface PaseVideo {
  url: string;
  token: string;
}

/**
 * Quién se ve y se oye en la sala.
 *
 * - En la mesa (sala principal) todos ven y oyen; emiten los jugadores y los
 *   narradores. De noche, nadie emite cámara (solo voz).
 * - Quien está en una conversación privada no emite en la mesa: su cámara y su
 *   voz solo llegan a los de su conversación (que tiene su propia sala de vídeo,
 *   con cámara también de noche). Los visitantes que la escuchan no emiten.
 *   Si el narrador no oculta las cámaras de las conversaciones (Preferencias >
 *   Partida), sus miembros siguen emitiendo la cámara en la mesa, sin la voz.
 *
 * Firma los pases (solo a quien está en la sala o en la conversación) y, cada vez
 * que cambia la sala, ajusta los permisos de quien ya está dentro y saca a quien
 * ya no debe estar. No sabe de LiveKit: usa un IVideollamadaRepository.
 */
export class VideollamadaService {
  /** Lo último que se le dijo al servidor de vídeo, para no repetirlo. */
  private permisosMesa = new Map<string, string>();
  private miembrosVistos = new Map<string, string[]>();
  /** Los permisos de cada uno en cada conversación («conversación|id»), para cambiarlos cuando cambien. */
  private permisosVistos = new Map<string, string>();

  private readonly sala: Sala;
  private readonly video: VideollamadaModel;

  constructor(
    video: IVideollamadaRepository,
    private readonly juego: SalaDeJuego,
    private readonly conversaciones: Conversaciones,
  ) {
    this.sala = juego.sala;
    this.video = new VideollamadaModel(video);
  }

  private permisosEnMesa(id: string): PermisosVideo {
    return permisosEnMesa(this.juego, id, this.conversaciones.deParticipante(id));
  }

  private permisosEnConversacion(id: string, habla: boolean): PermisosVideo {
    return permisosEnConversacion(this.juego, id, habla);
  }

  /**
   * El pase para entrar en la mesa («principal») o en una conversación (su id).
   * Lanza VideollamadaError si no puede.
   */
  async pase(participanteId: string, cual: string): Promise<PaseVideo> {
    const p = this.sala.participantes.buscar(participanteId);
    if (!p) throw new VideollamadaError('Ya no estás en la sala.');
    if (cual === SALA_PRINCIPAL) {
      const token = await this.video.pase({ sala: SALA_VIDEO_PRINCIPAL, identidad: p.id, nombre: p.nombre, permisos: this.permisosEnMesa(p.id) });
      return { url: this.video.urlPublica, token };
    }
    const conversacion = this.conversaciones.deParticipante(p.id);
    if (!conversacion || conversacion.id !== cual) throw new VideollamadaError('No estás en esa conversación.');
    // Los miembros hablan y se ven; los oyentes (visitantes) solo escuchan y miran
    const habla = conversacion.miembros.includes(p.id);
    const token = await this.video.pase({ sala: salaDeConversacion(cual), identidad: p.id, nombre: p.nombre, permisos: this.permisosEnConversacion(p.id, habla) });
    return { url: this.video.urlPublica, token };
  }

  /**
   * Pone el servidor de vídeo al día con la sala: permisos en la mesa de cada
   * uno, fuera de la mesa quien se ha ido, fuera de cada conversación quien ya
   * no está en ella, y cerradas las que se han terminado.
   */
  sincronizar(): void {
    const presentes = new Set(this.sala.participantes.participantes().map((p) => p.id));
    for (const id of presentes) {
      const permisos = this.permisosEnMesa(id);
      const clave = JSON.stringify(permisos);
      if (this.permisosMesa.get(id) === clave) continue;
      this.permisosMesa.set(id, clave);
      void this.video.cambiarPermisos(SALA_VIDEO_PRINCIPAL, id, permisos);
    }
    for (const id of [...this.permisosMesa.keys()]) {
      if (presentes.has(id)) continue;
      this.permisosMesa.delete(id);
      void this.video.expulsar(SALA_VIDEO_PRINCIPAL, id);
    }

    const actuales = new Map(this.conversaciones.lista().map((c) => [c.id, [...c.miembros, ...c.oyentes]]));
    for (const [id, miembros] of this.miembrosVistos) {
      const ahora = actuales.get(id);
      if (!ahora) {
        void this.video.cerrarSala(salaDeConversacion(id));
        continue;
      }
      for (const m of miembros) if (!ahora.includes(m)) void this.video.expulsar(salaDeConversacion(id), m);
    }
    this.miembrosVistos = actuales;

    // Quien pasa de escuchar a hablar (un narrador que entra) o al revés, o calla
    // por el silencio, sin salir de la sala de vídeo: se le cambian los permisos ahí
    // dentro. (Quien acaba de entrar ya los tiene en su pase.)
    const permisos = new Map<string, { conversacion: string; id: string; permisos: PermisosVideo }>();
    for (const c of this.conversaciones.lista()) {
      for (const m of c.miembros) permisos.set(`${c.id}|${m}`, { conversacion: c.id, id: m, permisos: this.permisosEnConversacion(m, true) });
      for (const o of c.oyentes) permisos.set(`${c.id}|${o}`, { conversacion: c.id, id: o, permisos: this.permisosEnConversacion(o, false) });
    }
    const vistos = new Map<string, string>();
    for (const [clave, { conversacion, id, permisos: p }] of permisos) {
      const ahora = JSON.stringify(p);
      vistos.set(clave, ahora);
      const antes = this.permisosVistos.get(clave);
      if (antes && antes !== ahora) void this.video.cambiarPermisos(salaDeConversacion(conversacion), id, p);
    }
    this.permisosVistos = vistos;
  }
}
