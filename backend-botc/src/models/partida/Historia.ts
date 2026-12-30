import { PartesHistoria, type Foto, type Restaurable } from './PartesHistoria';
import { PasosHistoria, type Paso, type Quien } from './PasosHistoria';

/**
 * Qué se hace si un paso cambia algo de lo que tiene que quedar en el diario sin
 * apuntarlo: no pasa (falla), se avisa en la consola o se deja estar.
 */
export type CambioSinHecho = 'falla' | 'avisa' | 'calla';

const SI_CAMBIA_SIN_HECHO: Record<CambioSinHecho, (aviso: string) => void> = {
  falla: (aviso) => {
    throw new Error(aviso);
  },
  avisa: (aviso) => console.error(aviso),
  calla: () => undefined,
};

/**
 * Por dónde entra todo lo que cambia la partida: lo que piden los participantes
 * (por los servicios de la sala), el narrador virtual y lo que pasa solo (la
 * votación que avanza con el tiempo). Cada cambio es un paso: lo que se hace
 * dentro de otro paso es parte de él. Antes de cada paso que cambia algo se
 * guarda cómo estaba todo, para deshacerlo (patrón Memento): el último paso, o
 * hasta antes del último cambio de fase. Lo que pasa solo se junta con el paso
 * anterior (la votación, con su nominación). No comprueba permisos.
 */
export class Historia {
  private readonly partes = new PartesHistoria();
  private readonly pasos = new PasosHistoria();
  /** Cuántos pasos hay abiertos ahora (uno dentro de otro). */
  private abiertos = 0;
  /** Se ha deshecho algo en el paso abierto: ese paso no se guarda. */
  private deshecho = false;
  private oyentes: ((paso: Paso | null) => void)[] = [];

  /** `cambioSinHecho`: el guardarraíl del diario (ver guardar). Si no se dice otra cosa, falla. */
  constructor(private readonly cambioSinHecho: CambioSinHecho = 'falla') {}

  /**
   * Una parte de lo que se guarda en cada paso: la partida ('partida', de la que se
   * lee la fase) y lo que haya que deshacer con ella.
   */
  registrar<I>(nombre: string, parte: Restaurable<I>): void {
    this.partes.registrar(nombre, parte);
  }

  /** Para enterarse de cada paso que se guarda (null: se ha deshecho, ver deshacer). */
  alCambiar(oyente: (paso: Paso | null) => void): void {
    this.oyentes.push(oyente);
  }

  /** Hace un paso: `hacer`, en nombre de `quien`, por el caso de uso `uso`. Devuelve lo que devuelva. */
  hacer<T>(quien: Quien, uso: string, hacer: () => T): T {
    if (this.abiertos > 0) return this.dentro(hacer);
    const antes = this.instantanea();
    this.deshecho = false;
    const hecho = this.dentro(hacer);
    if (!this.deshecho) this.guardar(quien, uso, antes);
    return hecho;
  }

  /** Si se está haciendo un paso ahora. */
  enCurso(): boolean {
    return this.abiertos > 0;
  }

  /** El último paso que se puede deshacer, o null. */
  ultimo(): Paso | null {
    return this.pasos.ultimo();
  }

  /** Se puede volver a antes del último cambio de fase. */
  puedeVolverDeFase(): boolean {
    return this.pasos.hayCambioDeFase();
  }

  /** Deshace el último paso: todo vuelve a como estaba antes. Devuelve el paso deshecho, o null. */
  deshacer(): Paso | null {
    return this.volverA(this.pasos.quitarUltimo());
  }

  /**
   * Vuelve a como estaba todo justo antes del último cambio de fase: lo que se hizo
   * después se deshace. Devuelve ese paso, o null si no hay.
   */
  volverDeFase(): Paso | null {
    return this.volverA(this.pasos.quitarDesdeLaFase());
  }

  /** Cómo está ahora cada parte. */
  instantanea(): Foto {
    return this.partes.instantanea();
  }

  private volverA(paso: Paso | null): Paso | null {
    if (!paso) return null;
    this.partes.restaurar(paso.antes);
    this.deshecho = true;
    this.avisar(null);
    return paso;
  }

  private dentro<T>(hacer: () => T): T {
    this.abiertos += 1;
    try {
      return hacer();
    } finally {
      this.abiertos -= 1;
    }
  }

  /** Guarda el paso si ha cambiado algo; lo que pasa solo, con el anterior. Antes, el guardarraíl del diario. */
  private guardar(quien: Quien, uso: string, antes: Foto): void {
    const despues = this.instantanea();
    if (this.partes.huella(antes) === this.partes.huella(despues)) return;
    for (const que of this.partes.cambiosSinHecho(antes, despues)) SI_CAMBIA_SIN_HECHO[this.cambioSinHecho](`[Historia] «${uso}» ha cambiado ${que} sin apuntarlo en el diario.`);
    if (quien === 'sistema' && this.pasos.ultimo()) return;
    const paso: Paso = { quien, uso, antes, cambiaFase: this.partes.fase(antes) !== this.partes.fase(despues) };
    this.pasos.anadir(paso);
    this.avisar(paso);
  }

  private avisar(paso: Paso | null): void {
    for (const oyente of this.oyentes) oyente(paso);
  }
}
