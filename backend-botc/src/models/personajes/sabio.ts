import type { OpcionDespertar } from '../partida/despertar';
import {
  droison,
  esteJugadorEs,
  falta,
  informar,
  RecibeInformacion,
  tarjeta,
  type ContextoNoche,
  type Resultado,
} from '../partida/habilidades/HabilidadNocturna';
import type { Jugador } from '../partida/Jugador';
import type { DefinicionPersonaje } from './DefinicionPersonaje';

/** Le ha matado el demonio esta noche: muere y lleva el recordatorio de un demonio (su «Dead»). */
const muereAManosDelDemonio = (ctx: ContextoNoche, jugador: Jugador) =>
  jugador.muertePendiente && jugador.recordatorios.some((r) => ctx.personaje(r.personaje)?.tipo === 'demon');

const demonioDeVerdad = (ctx: ContextoNoche, a: Jugador) => ctx.percepcion(a).esDemonio()[0];

/**
 * El Sabio: si le mata el demonio, despierta y sabe que es uno de dos jugadores.
 * Cuál es el otro lo elige el narrador (lo revisa siempre), y también si le enseña
 * a quien puede registrar como demonio (ver Percepcion); droison, también puede
 * enseñarle dos que no lo son.
 */
class Sabio extends RecibeInformacion {
  constructor() {
    super('sage');
    this.despiertaAlMorir = true;
    this.tipoEnsenado = 'demon';
  }

  preparar(ctx: ContextoNoche, jugador: Jugador): Resultado {
    if (jugador.muerto) return falta([{ tipo: 'muerto' }]);
    if (!muereAManosDelDemonio(ctx, jugador)) return falta([{ tipo: 'noMuere' }]);
    return informar(ctx, jugador, this.informacion(ctx, jugador), { siempreRevisa: true });
  }

  /** Sin repetir la misma tarjeta (la primera, la de verdad). */
  protected informacion(ctx: ContextoNoche, jugador: Jugador) {
    const otros = ctx.plaza().filter((a) => a.id !== jugador.id);
    const falsas = droison(ctx, jugador) ? this.falsas(ctx, otros) : [];
    const opciones = new Map<string, OpcionDespertar>();
    for (const o of [...this.ciertas(ctx, otros), ...falsas]) if (!opciones.has(JSON.stringify(o.envio))) opciones.set(JSON.stringify(o.envio), o);
    return { opciones: [...opciones.values()] };
  }

  /** La tarjeta con dos jugadores, en el orden de la plaza: que no se sepa cuál es. */
  private pareja(ctx: ContextoNoche, [a, b]: [Jugador, Jugador], personaje: string, registra = false): OpcionDespertar {
    const jugadores = ctx.plaza().filter((x) => x.id === a.id || x.id === b.id).map((x) => x.id);
    return { envio: tarjeta('esteJugadorEs', { jugadores, personajes: [personaje] }), registros: registra ? [{ jugador: a.id, como: 'demonio' }] : [] };
  }

  /** Quien puede registrar como demonio (el de verdad, primero), y como cuál, con cada uno de los otros. */
  private ciertas(ctx: ContextoNoche, otros: Jugador[]): OpcionDespertar[] {
    const comoDemonio = (a: Jugador) => ctx.percepcion(a).personaje().find((p) => p && ctx.personaje(p)?.tipo === 'demon');
    const puede = otros.filter((a) => !demonioDeVerdad(ctx, a) && ctx.percepcion(a).esDemonio().includes(true));
    const candidatos = [...otros.filter((a) => demonioDeVerdad(ctx, a)), ...puede];
    return candidatos.flatMap((c) => {
      const personaje = comoDemonio(c);
      return personaje ? otros.filter((a) => a !== c).map((a) => this.pareja(ctx, [c, a], personaje, !demonioDeVerdad(ctx, c))) : [];
    });
  }

  /** Droison, también dos que no son el demonio (con el demonio que hay, o el Imp). */
  private falsas(ctx: ContextoNoche, otros: Jugador[]): OpcionDespertar[] {
    const demonio = otros.find((a) => demonioDeVerdad(ctx, a));
    const personaje = demonio ? ctx.identidad(demonio)! : 'imp';
    const sinDemonio = otros.filter((a) => !demonioDeVerdad(ctx, a));
    return sinDemonio.flatMap((a, i) => sinDemonio.slice(i + 1).map((b) => this.pareja(ctx, [a, b], personaje)));
  }
}
const deNoche = new Sabio();

export const sabio: DefinicionPersonaje = { deNoche };
