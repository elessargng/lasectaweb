import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import { AdmisionBolsa } from './AdmisionBolsa';
import { CuentaDelReparto } from './CuentaDelReparto';
import { ReglasBolsa } from './ReglasBolsa';
import { RepartoBolsa } from './RepartoBolsa';
import { SorteoBolsa } from './SorteoBolsa';
import { ERROR_REPETIDOS, MAX_REPETIDOS, TIPOS_EN_BOLSA, type BolsaAlAzar, type EntornoBolsa, type InstantaneaBolsa } from './tiposBolsa';

export { esTeensy, firmaDelReparto, MAX_REPETIDOS, TIPOS_EN_BOLSA } from './tiposBolsa';
export type { BolsaAlAzar, EntornoBolsa, EstadoReparto, InstantaneaBolsa, PersonajeParaBolsa, PoderBolsa, PoderDe } from './tiposBolsa';

/** Las fichas con tantas de ese personaje: las de más, fuera; las que falten, donde estaba la primera (o al final). */
function conTantas(fichas: readonly string[], id: string, cantidad: number): string[] {
  const otros = fichas.filter((f) => f !== id);
  const primera = fichas.indexOf(id);
  const donde = primera < 0 ? otros.length : fichas.slice(0, primera).filter((f) => f !== id).length;
  return [...otros.slice(0, donde), ...Array.from({ length: cantidad }, () => id), ...otros.slice(donde)];
}

/**
 * La bolsa de la partida: los personajes que el narrador mete para repartir (en el
 * orden en que se metieron), sus reglas (cuántos de cada tipo tocan con los
 * personajes que la cambian, qué no cuadra, sortearla) y el reparto de sus fichas
 * entre los asientos, cada cosa en su pieza (reglas, sorteo, reparto, cuenta). No sabe de ningún personaje: cada uno trae su PoderBolsa. No
 * comprueba permisos.
 */
export class Bolsa {
  private personajes: string[] = [];
  private readonly admision: AdmisionBolsa;
  readonly reglas: ReglasBolsa;
  readonly sorteo: SorteoBolsa;
  /** El reparto de las fichas entre los asientos. */
  readonly reparto: RepartoBolsa;
  /** Lo que se cuenta del reparto, y si cuadra. */
  readonly cuenta: CuentaDelReparto;

  constructor(private readonly entorno: EntornoBolsa) {
    this.admision = new AdmisionBolsa(entorno);
    this.reglas = new ReglasBolsa((id) => entorno.poderDe(id));
    this.sorteo = new SorteoBolsa(this.reglas);
    this.reparto = new RepartoBolsa(entorno, this);
    this.cuenta = new CuentaDelReparto({ entorno, bolsa: this, reglas: this.reglas, reparto: this.reparto });
  }

  fichas(): string[] {
    return [...this.personajes];
  }

  contiene(personajeId: string): boolean {
    return this.personajes.includes(personajeId);
  }

  /** Los viajeros metidos en la bolsa: se reparten con los demás, pero no cuentan para el reparto por tipos. */
  viajeros(): number {
    return this.personajes.filter((id) => this.entorno.esViajero(id)).length;
  }

  /** El narrador mete en la bolsa un personaje del guion (de los que van en ella: ver TIPOS_EN_BOLSA), o lo saca si ya estaba. Devuelve el error, si lo hay. */
  meterOSacar(personajeId: string): string | null {
    const personaje = this.entorno.personaje(personajeId);
    if (!personaje) return 'Ese personaje no está en el guion.';
    if (!TIPOS_EN_BOLSA.includes(personaje.tipo)) return 'En la bolsa solo van aldeanos, forasteros, esbirros, demonios y viajeros.';
    this.personajes = conTantas(this.personajes, personaje.id, this.contiene(personaje.id) ? 0 : 1);
    return null;
  }

  /**
   * Cuántas fichas de un personaje hay en la bolsa (0 lo saca): quita las de más o
   * añade las que falten, donde estaba la primera (o al final). Más de una, solo si
   * puede repetirse (ver AdmisionBolsa). Devuelve el error, si lo hay.
   */
  ponerEnBolsa(personajeId: string, cantidad: number): string | null {
    const personaje = this.entorno.personaje(personajeId);
    if (!personaje || !TIPOS_EN_BOLSA.includes(personaje.tipo)) return 'Ese personaje no va en la bolsa.';
    if (!Number.isInteger(cantidad) || cantidad < 0 || cantidad > MAX_REPETIDOS) return 'Cantidad desconocida.';
    if (cantidad > 1 && !this.admision.puedeRepetirse(personaje)) return ERROR_REPETIDOS;
    this.personajes = conTantas(this.personajes, personaje.id, cantidad);
    return null;
  }

  /**
   * Llena la bolsa de una vez: sustituye sus aldeanos, forasteros, esbirros y
   * demonios por estos, que tienen que ser del guion y no viajeros; los viajeros se
   * quedan. Repetidos, solo los que pueden. Devuelve el error, si lo hay.
   */
  llenar(personajes: readonly string[]): string | null {
    const error = this.admision.noCaben(personajes);
    if (!error) this.personajes = [...this.personajes.filter((id) => this.entorno.esViajero(id)), ...personajes];
    return error;
  }

  /** Sortea una bolsa con los personajes del guion (ver SorteoBolsa) y la llena (los viajeros se quedan). Sin reparto (menos de 5 jugadores), un error. */
  llenarAlAzar(): { error: string } | BolsaAlAzar<PersonajeDeGuion> {
    const sorteo = this.sorteo.sortear(this.entorno.personajes(), this.reparto.distribucion(), this.entorno.npcs(), this.entorno.azar);
    if (!sorteo) return { error: 'No hay reparto para tan pocos jugadores.' };
    const error = this.llenar(sorteo.personajes);
    return error ? { error } : sorteo;
  }

  /** Vacía la bolsa entera (también los viajeros). */
  vaciar(): void {
    this.personajes = [];
  }

  /** Otra partida: la bolsa vacía y sin reparto aceptado. */
  olvidar(): void {
    this.vaciar();
    this.cuenta.aceptarSetup(null);
  }

  /** Una copia de la bolsa, para volver a ella (ver restaurar). */
  instantanea(): InstantaneaBolsa {
    return { personajes: [...this.personajes], setupAceptado: this.cuenta.setupAceptado() };
  }

  restaurar({ personajes, setupAceptado }: InstantaneaBolsa): void {
    this.personajes = [...personajes];
    this.cuenta.aceptarSetup(setupAceptado);
  }
}
