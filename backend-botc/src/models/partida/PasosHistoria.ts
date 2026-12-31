import type { Foto } from './PartesHistoria';

/** Quién hace algo en la partida: un participante (su id) o la propia sala (los temporizadores). */
export type Quien = string | 'sistema';

/** Cómo estaba todo antes de un paso, y qué paso fue. */
export interface Paso {
  quien: Quien;
  uso: string;
  /** Cada parte (ver Historia.registrar), como estaba antes del paso. */
  antes: Foto;
  /** El paso cambió de fase (anocheció, amaneció, o se limpió el grimorio). */
  cambiaFase: boolean;
}

/** Cuántos pasos se pueden deshacer, como mucho (los más antiguos se olvidan). */
export const PASOS_MAX = 300;

/** Los pasos que se pueden deshacer, del más antiguo al último. */
export class PasosHistoria {
  private pasos: Paso[] = [];

  /** El último paso, o null. */
  ultimo(): Paso | null {
    return this.pasos[this.pasos.length - 1] ?? null;
  }

  /** Hay algún paso que cambió de fase. */
  hayCambioDeFase(): boolean {
    return this.pasos.some((p) => p.cambiaFase);
  }

  /** Apunta un paso; si ya hay demasiados, olvida el más antiguo. */
  anadir(paso: Paso): void {
    this.pasos.push(paso);
    if (this.pasos.length > PASOS_MAX) this.pasos.shift();
  }

  /** Quita el último paso y lo devuelve, o null si no hay. */
  quitarUltimo(): Paso | null {
    return this.pasos.pop() ?? null;
  }

  /** Quita el último paso que cambió de fase y todos los de después; devuelve ese paso, o null si no hay. */
  quitarDesdeLaFase(): Paso | null {
    const i = this.pasos.map((p) => p.cambiaFase).lastIndexOf(true);
    if (i < 0) return null;
    return this.pasos.splice(i)[0];
  }
}
