import type { EntradasSala } from './EntradasSala';
import { MANO_BAJADA, type Participante } from './participante';
import type { Rol } from './persona';

/** Un participante ha cambiado de papel. */
export type OyenteRol = (participanteId: string) => void;

/** Los papeles de la sala: quién narra, quién juega y quién mira. */
export class PapelesSala {
  private readonly oyentes: OyenteRol[] = [];

  constructor(private readonly entradas: EntradasSala) {}

  /** Se apunta a los cambios de papel. */
  alCambiarRol(oyente: OyenteRol): void {
    this.oyentes.push(oyente);
  }

  /** Los narradores que están en la sala. */
  narradores(): Participante[] {
    return this.entradas.todas().flatMap((e) => (e.participante.rol === 'narrador' ? [e.participante] : []));
  }

  hayNarrador(): boolean {
    return this.narradores().length > 0;
  }

  /**
   * Cambia el papel de alguien. No comprueba permisos: eso lo hace quien lo pide
   * (ver los servicios de services/).
   */
  cambiarRol(id: string, rol: Rol): void {
    const participante = this.entradas.participante(id);
    if (!participante) return;
    const cambia = participante.rol !== rol;
    participante.rol = rol;
    if (cambia) for (const oyente of this.oyentes) oyente(id);
    // La mano es de jugadores y narradores, y de su papel: quien cambia de papel la baja.
    if (cambia || rol === 'visitante') Object.assign(participante, MANO_BAJADA);
  }

  /** Hace narrador a alguien de la sala que no lo es. Devuelve el error, si lo hay. */
  nombrarNarrador(id: string): string | null {
    const elegido = this.entradas.participante(id);
    if (!elegido) return 'Esa persona ya no está en la sala.';
    if (elegido.rol === 'narrador') return `${elegido.nombre} ya es narrador.`;
    this.cambiarRol(elegido.id, 'narrador');
    return null;
  }

  /** Un narrador quita el papel a otro (pasa a visitante; uno mismo, no: eso es dejarlo). Devuelve el error, si lo hay. */
  quitarNarrador(yoId: string, id: string): string | null {
    const elegido = this.entradas.participante(id);
    if (!elegido) return 'Esa persona ya no está en la sala.';
    if (elegido.id === yoId) return 'Para dejar de narrar, usa «Dejar de ser narrador».';
    if (elegido.rol !== 'narrador') return `${elegido.nombre} ya no es narrador.`;
    this.cambiarRol(elegido.id, 'visitante');
    return null;
  }
}
