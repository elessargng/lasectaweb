import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import type { Bolsa } from './Bolsa';
import { identidadDe } from './entornoGrimorio';
import type { ReglasBolsa } from './ReglasBolsa';
import type { RepartoBolsa } from './RepartoBolsa';
import { firmaDelReparto, repartidos, type EntornoBolsa, type EstadoReparto } from './tiposBolsa';
import type { Distribucion } from './tiposPartida';

/** Lo que hace falta para contar el reparto: la partida, la bolsa, sus reglas y cuántos juegan. */
export interface PiezasCuenta {
  entorno: EntornoBolsa;
  bolsa: Pick<Bolsa, 'fichas'>;
  reglas: ReglasBolsa;
  reparto: RepartoBolsa;
}

/** La cuenta del reparto, para el narrador: lo que hay de cada tipo, si cuadra y si lo ha dado por bueno. */
export class CuentaDelReparto {
  /** El reparto dado por bueno a mano (ver estado: aviso). */
  private aceptado: string | null = null;

  constructor(private readonly piezas: PiezasCuenta) {}

  setupAceptado(): string | null {
    return this.aceptado;
  }

  aceptarSetup(firma: string | null): void {
    this.aceptado = firma;
  }

  /**
   * Lo que se sabe del reparto, para el narrador: con la bolsa y con lo que se
   * cuenta (lo que hay en juego, por quien es cada uno de verdad, en cuanto hay
   * personajes en la plaza; si no, la bolsa). Solo en la preparación se avisa de lo
   * que no cuadra: luego el juego cambia personajes y ya no tiene por qué cuadrar.
   */
  estado(enPreparacion: boolean): EstadoReparto {
    const distribucion = this.piezas.reparto.distribucion();
    return { bolsa: this.deLaBolsa(distribucion), cuenta: this.deLaCuenta(distribucion, enPreparacion) };
  }

  private deLaBolsa(distribucion: Distribucion): EstadoReparto['bolsa'] {
    const { bolsa, reglas } = this.piezas;
    const presentes = this.conNpcs(bolsa.fichas());
    return { ajustado: reglas.ajustar(distribucion, presentes), problemas: reglas.problemas(this.contar(bolsa.fichas()), distribucion, presentes) };
  }

  /** Lo que no cuadra, solo con el reparto completo (mientras se prepara, siempre faltaría algo). */
  private deLaCuenta(distribucion: Distribucion, enPreparacion: boolean): EstadoReparto['cuenta'] {
    const { entorno, bolsa, reglas } = this.piezas;
    const enPlaza = entorno.plaza().some((a) => a.personaje);
    const ids = enPlaza ? this.identidades() : bolsa.fichas();
    const [cuentas, presentes] = [this.contar(ids), this.conNpcs(ids)];
    const problemas = repartidos(cuentas) === distribucion.jugadores ? reglas.problemas(cuentas, distribucion, presentes) : [];
    const firma = firmaDelReparto(cuentas, distribucion.jugadores);
    const aviso = enPreparacion && problemas.length > 0 && firma !== this.aceptado;
    return { donde: enPlaza ? 'juego' : 'bolsa', cuentas, ajustado: reglas.ajustar(distribucion, presentes), problemas, firma, aviso };
  }

  /**
   * Con todos los personajes ya puestos, si el reparto no cuadra lo más seguro es
   * que alguien no sea lo que cree: los del guion que no van en la bolsa (el
   * Borracho, si faltan forasteros; la Marioneta, si faltan esbirros o forasteros).
   */
  probables(): string[] {
    const { entorno, reglas, reparto } = this.piezas;
    const ids = this.identidades();
    const [cuentas, distribucion] = [this.contar(ids), reparto.distribucion()];
    if (repartidos(cuentas) === 0 || repartidos(cuentas) !== distribucion.jugadores) return [];
    const { forasteros, esbirros } = reglas.descuadres(cuentas, distribucion, this.conNpcs(ids));
    const delata = (p: PersonajeDeGuion) => (p.tipo === 'outsider' ? forasteros : forasteros || esbirros);
    return entorno.personajes().filter((p) => reglas.noVa(p.id) && delata(p)).map((p) => p.id);
  }

  private conNpcs(ids: readonly string[]): string[] {
    return [...ids, ...this.piezas.entorno.npcs()];
  }

  /** Quién es de verdad cada asiento de la plaza (por su «Is The …» o su ficha). */
  private identidades(): string[] {
    return this.piezas.entorno.plaza().flatMap((a) => identidadDe(a) ?? []);
  }

  /** Cuántos hay de cada tipo. */
  private contar(ids: readonly string[]): Record<string, number> {
    const cuentas: Record<string, number> = {};
    for (const id of ids) {
      const tipo = this.piezas.entorno.personaje(id)?.tipo;
      if (tipo) cuentas[tipo] = (cuentas[tipo] ?? 0) + 1;
    }
    return cuentas;
  }
}
