import { cuidadorLilmonsta, DEMONIO_LILMONSTA, esbirrosLilmonsta, recordatorioLilmonsta } from '../../personajes/lilMonsta';
import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'contextoNoche' | 'senalamientos' | 'senales' | 'grimorio' | 'fases' | 'guion' | 'bolsa'>;

/** Lil' Monsta: los esbirros eligen, señalando, quién lo cuida (ver personajes/lilMonsta.ts). */
export class LilMonstaEnJuego {
  constructor(private readonly p: Piezas) {}

  /**
   * Lil' Monsta (de noche, con él en el guion, sin demonio y con un esbirro de más):
   * despierta a los esbirros vivos y señalan, sin cuenta atrás, hasta que todos
   * eligen al mismo (ese lo cuida: ver resolver). Si no se puede, el error.
   */
  empezar(): string | null {
    const esbirros = this.esbirros();
    if (!esbirros) return "Lil' Monsta se empieza de noche, sin demonio en la plaza y con un esbirro de más.";
    const mensaje = "Esbirros, elegid quién cuida de Lil' Monsta";
    return this.p.senales.empezar({ tipo: 'lilmonsta', mensaje, segundos: null, senaladores: esbirros, objetivos: esbirros });
  }

  /** Si todos los esbirros sentados señalan al mismo, ese lo cuida: su «Is The Demon» pasa a él (solo hay uno). */
  resolver(): void {
    const s = this.p.senalamientos.senalamiento();
    const cuidador = s && cuidadorLilmonsta(this.p.contextoNoche(), s);
    if (!cuidador) return;
    this.p.senalamientos.congelar();
    const r = recordatorioLilmonsta(this.p.contextoNoche());
    if (!r) return;
    this.p.grimorio.recordatorios.quitarDeTodas(DEMONIO_LILMONSTA, r.indice);
    this.p.grimorio.recordatorios.ponerRecordatorio(cuidador, { personaje: DEMONIO_LILMONSTA, indice: r.indice, texto: r.texto });
  }

  /** Se puede empezar Lil' Monsta: los asientos de los esbirros vivos, o null. */
  esbirros(): string[] | null {
    return esbirrosLilmonsta(this.p.contextoNoche(), {
      noche: this.p.fases.actual().momento === 'noche',
      enElGuion: !!this.p.guion.actual()?.personajes.some((p) => p.id === DEMONIO_LILMONSTA),
      esbirrosQueTocan: this.p.bolsa.reparto.distribucion().esbirros,
    });
  }
}
