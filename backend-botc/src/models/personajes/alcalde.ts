import { sinRepetir } from './Objetivo';
import { droison, type ReglaPersonaje } from './ReglaPersonaje';
import type { DefinicionPersonaje } from './DefinicionPersonaje';

/** Con cuántos vivos gana el Alcalde si el día acaba sin ejecución. */
const VIVOS_ALCALDE = 3;

type AlterarObjetivo = NonNullable<ReglaPersonaje['alterarObjetivo']>;

/** La muerte que le manda un demonio le llega a él o, rebotada, a otro jugador vivo (no al demonio). */
const conRebote =
  (...[ctx, jugador, base]: Parameters<AlterarObjetivo>): ReturnType<AlterarObjetivo>['recibe'] =>
  (accion) => {
    if (accion.origen !== 'demonio' || accion.efecto !== 'matar' || accion.rebote) return base.recibe(accion);
    const otros = ctx.plaza().filter((a) => a.id !== jugador.id && !a.muerto && !a.muertePendiente && ctx.identidad(a) !== accion.personaje);
    return sinRepetir([...base.recibe(accion), ...otros.flatMap((a) => ctx.objetivo(a).recibe({ ...accion, rebote: true }))]);
  };

/**
 * Alcalde (Mayor): sano, si un demonio lo mata, la muerte puede rebotar a otro
 * jugador vivo (no al demonio): lo decide el narrador. Rebotada, a ese le llega
 * como a él (protegido, no muere nadie). Si el día acaba sin ejecución con tres
 * vivos (el demonio, uno), él vivo y sano, gana el bien.
 */
const regla: ReglaPersonaje = {
  personaje: 'mayor',
  alterarObjetivo: (ctx, jugador, base) => (ctx.identidad(jugador) === 'mayor' && !droison(ctx, jugador) ? { recibe: conRebote(ctx, jugador, base) } : base),
  ganador: (ctx, { vivos, sinEjecucion, hayDemonio }) =>
    sinEjecucion && hayDemonio && vivos.length === VIVOS_ALCALDE && vivos.some((a) => ctx.identidad(a) === 'mayor' && !droison(ctx, a))
      ? 'bueno'
      : undefined,
};

export const alcalde: DefinicionPersonaje = { regla };
