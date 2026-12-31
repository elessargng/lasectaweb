import type { HabilidadNocturna, Resultado } from './habilidades/HabilidadNocturna';
import type { Jugador } from './Jugador';
import type { EntornoDespertarGuiado, HabilidadNoche } from './tiposGuiado';
import type { TurnosGuiados } from './TurnosGuiados';

/** Quién despierta con cada habilidad y qué dice la habilidad de ellos. */
export class QuienDespierta {
  constructor(private readonly entorno: Pick<EntornoDespertarGuiado, 'ctx'>) {}

  /**
   * El asiento que despierta con un personaje: el de su ficha (el que cree serlo).
   * Antes uno vivo; si no, uno que muere esta noche; si no, cualquiera.
   */
  asientoDe(personaje: string): Jugador | null {
    const con = this.entorno.ctx.plaza().filter((a) => a.personaje === personaje);
    return con.find((a) => !a.muerto && !a.muertePendiente) ?? con.find((a) => !a.muerto) ?? con[0] ?? null;
  }

  /** Los que despiertan con una habilidad: el de su ficha o, los esbirros y el demonio, cada uno. */
  asientosDe(habilidad: HabilidadNocturna): Jugador[] {
    if (habilidad.despiertan) return habilidad.despiertan(this.entorno.ctx);
    const jugador = this.asientoDe(habilidad.personaje);
    return jugador ? [jugador] : [];
  }

  /**
   * Lo que dice una habilidad de todos los que despiertan con ella: lo peor de
   * cada uno (falta, revisar, listo), con sus avisos sin repetir. Las opciones, las del primero.
   */
  preparar(habilidad: HabilidadNocturna, jugadores: Jugador[]): Pick<Resultado, 'estado' | 'avisos' | 'opciones'> {
    const resultados = jugadores.map((a) => habilidad.preparar(this.entorno.ctx, a));
    const estado = (['falta', 'revisar'] as const).find((e) => resultados.some((r) => r.estado === e)) ?? 'listo';
    const avisos = [...new Map(resultados.flatMap((r) => r.avisos).map((a) => [JSON.stringify(a), a])).values()];
    return { estado, avisos, opciones: resultados[0]?.opciones ?? [] };
  }

  /** Cada una de esas habilidades con ficha en la plaza: cómo está (por su turno de esta noche o, sin él, por lo que dice de quienes despiertan). */
  filas(habilidades: Iterable<HabilidadNocturna>, turnos: TurnosGuiados): HabilidadNoche[] {
    return [...habilidades].flatMap((h) => this.fila(h, turnos));
  }

  private fila(h: HabilidadNocturna, turnos: TurnosGuiados): HabilidadNoche[] {
    const jugadores = this.asientosDe(h);
    if (!jugadores.length) return [];
    const fila = { personaje: h.personaje, jugador: jugadores[0].id, jugadores: jugadores.map((a) => a.id) };
    const { estado, avisos, opciones } = turnos.de(h.personaje, jugadores[0].id) ?? this.preparar(h, jugadores);
    return [{ ...fila, estado, avisos, opciones }];
  }
}
