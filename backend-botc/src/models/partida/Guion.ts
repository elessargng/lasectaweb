import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';

/** El guion de la partida (ya resuelto por ResolutorGuiones) y sus personajes. */
export class Guion {
  private guion: GuionResueltoDto | null = null;
  /** Sube cada vez que cambia el guion, para mandarlo solo entonces. */
  private versionActual = 0;

  actual(): GuionResueltoDto | null {
    return this.guion;
  }

  version(): number {
    return this.versionActual;
  }

  cambiar(guion: GuionResueltoDto): void {
    this.guion = guion;
    this.versionActual += 1;
  }

  /**
   * El guion de ahora, para volver a él (ver restaurar). No se copia: un guion
   * resuelto no se cambia nunca, se sustituye.
   */
  instantanea(): GuionResueltoDto | null {
    return this.guion;
  }

  /** Vuelve a ese guion; si es otro, sube la versión (para mandarlo). */
  restaurar(guion: GuionResueltoDto | null): void {
    if (guion === this.guion) return;
    this.guion = guion;
    this.versionActual += 1;
  }

  /**
   * Un personaje de la partida: del guion o, aunque el guion no lo traiga, uno de
   * los viajeros o de los NPCs (legendarios y lóricos) del catálogo. undefined si no.
   */
  personaje(id: string): PersonajeDeGuion | undefined {
    const g = this.guion;
    if (!g) return undefined;
    return g.personajes.find((p) => p.id === id) ?? g.viajeros?.find((p) => p.id === id) ?? g.npcs?.find((p) => p.id === id);
  }

  /** Si el guion trae ese personaje (sin contar los viajeros ni los NPCs del catálogo). */
  trae(id: string): boolean {
    return !!this.guion?.personajes.some((p) => p.id === id);
  }

  /** Los ids de los personajes que trae el guion (ninguno, sin guion). */
  ids(): string[] {
    return this.guion?.personajes.map((p) => p.id) ?? [];
  }

  esViajero(id: string): boolean {
    return this.personaje(id)?.tipo === 'traveller';
  }
}
