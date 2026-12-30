import type { Bolsa } from '../Bolsa';
import type { Declaraciones } from '../Declaraciones';
import type { Despertares } from '../Despertares';
import type { DespertarGuiado } from '../DespertarGuiado';
import type { Entregas } from '../Entregas';
import type { Faroles } from '../Faroles';
import type { Fases } from '../Fases';
import type { Grimorio } from '../Grimorio';
import type { Guion } from '../Guion';
import type { Nominaciones } from '../Nominaciones';
import type { Npcs } from '../Npcs';
import type { Partida } from '../Partida';
import type { Revelacion } from '../Revelacion';
import type { Senalamientos } from '../Senalamientos';
import { cambioSinHecho } from './cambioSinHecho';

/** Lo de la plaza y la noche en una instantánea. */
interface InstantaneaDelJuego {
  guion: ReturnType<Guion['instantanea']>;
  fase: ReturnType<Fases['instantanea']>;
  grimorio: ReturnType<Grimorio['instantanea']>;
  nominaciones: ReturnType<Nominaciones['instantanea']>;
  despertares: ReturnType<Despertares['instantanea']>;
  guiado: ReturnType<DespertarGuiado['instantanea']>;
  faroles: ReturnType<Faroles['instantanea']>;
}

/** Lo demás de una instantánea. */
interface InstantaneaDeLoDemas {
  revelacion: ReturnType<Revelacion['instantanea']>;
  npcs: ReturnType<Npcs['instantanea']>;
  entregas: ReturnType<Entregas['instantanea']>;
  bolsa: ReturnType<Bolsa['instantanea']>;
  senalamiento: ReturnType<Senalamientos['instantanea']>;
  declaraciones: ReturnType<Declaraciones['instantanea']>;
  recordatorios: Record<string, boolean>;
  /** Cuántos hechos había apuntados (ver Registro.instantanea). */
  registro: number;
}

/** La partida en un momento (ver MemoriaPartida.instantanea). */
export interface InstantaneaPartida extends InstantaneaDelJuego, InstantaneaDeLoDemas {}

type Piezas = Pick<
  Partida,
  | 'historia' | 'guion' | 'fases' | 'grimorio' | 'nominaciones' | 'despertares' | 'guiado' | 'faroles'
  | 'revelacion' | 'npcs' | 'entregas' | 'bolsa' | 'senalamientos' | 'declaraciones' | 'recordatoriosNoche' | 'registro'
>;

/** El guion no se copia ni se compara entero: por lo que lo distingue. */
const huella = ({ guion, ...resto }: InstantaneaPartida) => JSON.stringify([guion && [guion.nombre, guion.edicion, guion.personajes.map((p) => p.id)], resto]);

/** Cómo está la partida en un momento, para volver a ello: es lo que se deshace con la historia. */
export class MemoriaPartida {
  constructor(private readonly p: Piezas) {
    const instantanea = () => this.instantanea();
    p.historia.registrar<InstantaneaPartida>('partida', { instantanea, restaurar: (i) => this.restaurar(i), huella, cambioSinHecho });
  }

  /**
   * Cómo está ahora la partida (una copia, sin referencias vivas salvo el guion, que
   * no cambia): para volver a ello (ver restaurar). No lleva lo que es de la sala:
   * quién se sienta dónde, los ajustes, el acceso al grimorio ni el reloj.
   */
  instantanea(): InstantaneaPartida {
    return { ...this.delJuego(), ...this.deLoDemas() };
  }

  /** Vuelve a como estaba la partida en una instantánea (ver instantanea). */
  restaurar(i: InstantaneaPartida): void {
    this.restaurarElJuego(i);
    this.restaurarLoDemas(i);
  }

  private delJuego(): InstantaneaDelJuego {
    const { guion, fases, grimorio, nominaciones, despertares, guiado, faroles } = this.p;
    const dia = { guion: guion.instantanea(), fase: fases.instantanea(), grimorio: grimorio.instantanea(), nominaciones: nominaciones.instantanea() };
    return { ...dia, despertares: despertares.instantanea(), guiado: guiado.instantanea(), faroles: faroles.instantanea() };
  }

  private deLoDemas(): InstantaneaDeLoDemas {
    const { revelacion, npcs, entregas, bolsa, senalamientos, declaraciones, recordatoriosNoche, registro } = this.p;
    const fin = { revelacion: revelacion.instantanea(), npcs: npcs.instantanea(), entregas: entregas.instantanea(), bolsa: bolsa.instantanea() };
    const dia = { senalamiento: senalamientos.instantanea(), declaraciones: declaraciones.instantanea() };
    return { ...fin, ...dia, recordatorios: recordatoriosNoche.instantanea(), registro: registro.instantanea() };
  }

  private restaurarElJuego(i: InstantaneaDelJuego): void {
    this.p.guion.restaurar(i.guion);
    this.p.fases.restaurar(i.fase);
    this.p.grimorio.restaurar(i.grimorio);
    this.p.nominaciones.restaurar(i.nominaciones);
    this.p.despertares.restaurar(i.despertares);
    this.p.guiado.restaurar(i.guiado);
    this.p.faroles.restaurar(i.faroles);
  }

  private restaurarLoDemas(i: InstantaneaDeLoDemas): void {
    this.p.revelacion.restaurar(i.revelacion);
    this.p.npcs.restaurar(i.npcs);
    this.p.entregas.restaurar(i.entregas);
    this.p.bolsa.restaurar(i.bolsa);
    this.p.senalamientos.restaurar(i.senalamiento);
    this.p.declaraciones.restaurar(i.declaraciones);
    this.p.recordatoriosNoche.restaurar(i.recordatorios);
    this.p.registro.restaurar(i.registro);
  }
}
