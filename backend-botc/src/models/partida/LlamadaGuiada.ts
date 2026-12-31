import type { EnvioDespertar } from './despertar';
import type { EfectosGuiados } from './EfectosGuiados';
import type { HabilidadNocturna, Resultado } from './habilidades/HabilidadNocturna';
import type { Jugador } from './Jugador';
import type { QuienDespierta } from './QuienDespierta';
import type { EntornoDespertarGuiado, Turno } from './tiposGuiado';
import type { TurnosGuiados } from './TurnosGuiados';

const HAY_QUE_REVISAR = 'Antes hay que revisar lo que se le manda.';

/** Por qué no se puede despertar ahora con esa habilidad (por su turno de esta noche o por lo que dice de cada uno), o null. */
function noSeDespierta(turno: Turno | undefined, preparados: Resultado[]): string | null {
  if (turno?.estado === 'hecho') return 'Ya se ha despertado esta noche.';
  if (turno?.estado === 'revisar') return HAY_QUE_REVISAR;
  if (preparados.some((p) => p.estado === 'falta')) return 'Falta algo en el grimorio.';
  return preparados.some((p) => p.estado === 'revisar') ? HAY_QUE_REVISAR : null;
}

/** Lo que hace falta para llamar a un personaje: la sala, los turnos de la noche, quién despierta y lo que pasa después. */
export interface PiezasLlamada {
  entorno: EntornoDespertarGuiado;
  turnos: TurnosGuiados;
  quien: QuienDespierta;
  efectos: EfectosGuiados;
}

/** El narrador llama a un personaje desde el orden de noche: lo despierta o le manda lo que ha revisado. */
export class LlamadaGuiada {
  constructor(private readonly piezas: PiezasLlamada) {}

  /**
   * Despierta a un personaje según su habilidad (a los esbirros o al demonio, a
   * cada uno): si elige, se le pide que elija (otra vez, si aún no lo ha hecho); si
   * no, se le manda lo que sabe. Solo si está listo. Devuelve el error, si lo hay.
   */
  despertar(personaje: string): string | null {
    const habilidad = this.piezas.entorno.habilidades().get(personaje);
    if (!habilidad) return 'Ese personaje no se despierta solo.';
    const jugadores = this.piezas.quien.asientosDe(habilidad);
    if (!jugadores.length) return 'Nadie lleva ese personaje.';
    const turno = this.piezas.turnos.de(personaje, jugadores[0].id);
    if (turno?.estado === 'hecho' || turno?.estado === 'revisar') return noSeDespierta(turno, []);
    const preparados = jugadores.map((a) => habilidad.preparar(this.piezas.entorno.ctx, a));
    return noSeDespierta(turno, preparados) ?? this.aCadaUno({ personaje, habilidad }, jugadores, preparados);
  }

  /** Despierta a cada uno de los que despiertan con la habilidad, con lo que dice de él. */
  private aCadaUno({ personaje, habilidad }: { personaje: string; habilidad: HabilidadNocturna }, jugadores: Jugador[], preparados: Resultado[]): string | null {
    for (const [i, jugador] of jugadores.entries()) {
      const error = this.piezas.entorno.despertar(jugador.id);
      if (error) return error;
      const deQuien = { personaje, asiento: jugador.id, avisos: preparados[i].avisos };
      if (habilidad.eleccion) this.piezas.efectos.pedirEleccion(deQuien, habilidad.eleccion);
      else this.piezas.efectos.aplicar(personaje, jugador, preparados[i]);
    }
    return null;
  }

  /**
   * El narrador manda lo revisado (una de las opciones o lo que haya cambiado): se
   * le manda y la fila queda hecha. Lo demás (recordatorios, muertes) lo pone él.
   * Devuelve el error, si lo hay.
   */
  resolver(personaje: string, envio: EnvioDespertar): string | null {
    const habilidad = this.piezas.entorno.habilidades().get(personaje);
    const jugador = this.piezas.quien.asientoDe(personaje);
    if (!habilidad || !jugador) return 'Nadie lleva ese personaje.';
    const preparado = this.piezas.turnos.de(personaje, jugador.id) ?? habilidad.preparar(this.piezas.entorno.ctx, jugador);
    const error = preparado.estado === 'revisar' ? this.piezas.entorno.despertar(jugador.id) : 'No hay nada que revisar.';
    if (!error) this.piezas.efectos.mandarRevisado({ personaje, asiento: jugador.id, avisos: preparado.avisos }, envio);
    return error;
  }
}
