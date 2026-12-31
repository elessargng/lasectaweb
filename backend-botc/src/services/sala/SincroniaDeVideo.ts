import { permisosEnConversacion, permisosEnMesa } from '../../models/sala/video';
import type { VideollamadaModel } from '../../models/sala/VideollamadaModel';
import type { SalaCompartida } from './SalaCompartida';
import type { SalasDeVideo } from './SalasDeVideo';

/**
 * Tiene el servidor de vídeo al día con la sala: los permisos de cada uno en la plaza,
 * fuera de ella quien se ha ido, fuera de cada conversación quien ya no está en ella,
 * y cerradas las que se han terminado. Recuerda lo último que le dijo, para no repetirlo.
 */
export class SincroniaDeVideo {
  private permisosMesa = new Map<string, string>();
  private miembrosVistos = new Map<string, string[]>();
  /** Los permisos de cada uno en cada conversación («conversación|id»), para cambiarlos cuando cambien. */
  private permisosVistos = new Map<string, string>();

  constructor(
    private readonly video: VideollamadaModel,
    private readonly salas: SalasDeVideo,
    private readonly sala: Pick<SalaCompartida, 'juego' | 'conversaciones'>,
  ) {}

  /** Las conversaciones que tienen su sala de vídeo abierta. */
  conversacionesAbiertas(): string[] {
    return [...this.miembrosVistos.keys()];
  }

  sincronizar(): void {
    this.laPlaza();
    this.lasConversaciones();
    this.losPermisosEnConversacion();
  }

  private laPlaza(): void {
    const presentes = new Set(this.sala.juego.sala.participantes.participantes().map((p) => p.id));
    for (const id of presentes) this.permisosEnLaPlaza(id);
    for (const id of [...this.permisosMesa.keys()].filter((x) => !presentes.has(x))) {
      this.permisosMesa.delete(id);
      void this.video.expulsar(this.salas.plaza, id);
    }
  }

  private permisosEnLaPlaza(id: string): void {
    const permisos = permisosEnMesa(this.sala.juego, id, this.sala.conversaciones.deParticipante(id));
    const clave = JSON.stringify(permisos);
    if (this.permisosMesa.get(id) === clave) return;
    this.permisosMesa.set(id, clave);
    void this.video.cambiarPermisos(this.salas.plaza, id, permisos);
  }

  private lasConversaciones(): void {
    const actuales = new Map(this.sala.conversaciones.lista().map((c) => [c.id, [...c.miembros, ...c.oyentes]]));
    for (const [id, miembros] of this.miembrosVistos) {
      const ahora = actuales.get(id);
      if (!ahora) void this.video.cerrarSala(this.salas.deConversacion(id));
      else for (const m of miembros) if (!ahora.includes(m)) void this.video.expulsar(this.salas.deConversacion(id), m);
    }
    this.miembrosVistos = actuales;
  }

  /**
   * Quien pasa de escuchar a hablar (un narrador que entra) o al revés, o calla por el
   * silencio, sin salir de la sala de vídeo: se le cambian los permisos ahí dentro.
   * (Quien acaba de entrar ya los tiene en su pase.)
   */
  private losPermisosEnConversacion(): void {
    const vistos = new Map<string, string>();
    for (const [clave, { conversacion, id, habla }] of this.enConversacion()) {
      const permisos = permisosEnConversacion(this.sala.juego, id, habla);
      const [antes, ahora] = [this.permisosVistos.get(clave), JSON.stringify(permisos)];
      vistos.set(clave, ahora);
      if (antes && antes !== ahora) void this.video.cambiarPermisos(this.salas.deConversacion(conversacion), id, permisos);
    }
    this.permisosVistos = vistos;
  }

  /** Quién está en cada conversación («conversación|id») y si habla (los miembros) o solo escucha (los oyentes). */
  private enConversacion(): Map<string, { conversacion: string; id: string; habla: boolean }> {
    const todos = this.sala.conversaciones.lista().flatMap((c) => [
      ...c.miembros.map((id) => ({ conversacion: c.id, id, habla: true })),
      ...c.oyentes.map((id) => ({ conversacion: c.id, id, habla: false })),
    ]);
    return new Map(todos.map((x) => [`${x.conversacion}|${x.id}`, x]));
  }
}
