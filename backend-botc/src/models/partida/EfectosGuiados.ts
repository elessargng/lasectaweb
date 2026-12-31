import type { ColaDespertares } from './ColaDespertares';
import type { EleccionDespertar, EnvioDespertar } from './despertar';
import { tarjeta, type Resultado } from './habilidades/HabilidadNocturna';
import type { Jugador } from './Jugador';
import type { EntornoDespertarGuiado, Turno } from './tiposGuiado';
import type { TurnosGuiados } from './TurnosGuiados';

/** Lo que hace falta para hacer lo que dice una habilidad: la sala, los turnos de la noche y la cola de cada asiento. */
export interface PiezasEfectos {
  entorno: EntornoDespertarGuiado;
  turnos: TurnosGuiados;
  cola: ColaDespertares;
}

/** De qué habilidad y de qué asiento es un turno, con sus avisos. */
type DeQuien = Pick<Turno, 'personaje' | 'asiento' | 'avisos'>;

/** Lo que pasa con lo que dice una habilidad: lo que se pone en el grimorio, lo que se manda y cómo queda su turno. */
export class EfectosGuiados {
  /** El asiento del Imp que se ha elegido a sí mismo, hasta que el narrador dice quién es el nuevo. */
  impQueMuere: string | null = null;

  constructor(private readonly piezas: PiezasEfectos) {}

  /** Se le pide que elija: su turno queda esperando. */
  pedirEleccion(deQuien: DeQuien, eleccion: EleccionDespertar): void {
    this.piezas.cola.entregar(deQuien.asiento, { envio: tarjeta('eleccion'), eleccion });
    this.piezas.turnos.guardar({ ...deQuien, estado: 'esperando', opciones: [] });
  }

  /**
   * Lo que pasa con lo que dice la habilidad: si está listo, se hace; si no, queda para
   * revisar. `respuesta`: contesta a lo que ha elegido (se le manda ya, sin cola).
   */
  aplicar(personaje: string, jugador: Jugador, resultado: Resultado, respuesta = false): void {
    const { estado, avisos, opciones } = resultado;
    const deQuien = { personaje, asiento: jugador.id, avisos };
    if (estado !== 'listo') return this.piezas.turnos.guardar({ ...deQuien, estado: 'revisar', opciones });
    this.hacer(personaje, jugador, resultado.efectos);
    this.enviar(jugador.id, resultado, respuesta);
    this.piezas.turnos.guardar({ ...deQuien, estado: 'hecho', opciones: [] });
  }

  private hacer(personaje: string, jugador: Jugador, efectos: Resultado['efectos']): void {
    const { entorno } = this.piezas;
    for (const r of efectos.recordatorios) entorno.ponerRecordatorio(r.asiento, r.personaje ?? personaje, r.texto);
    if (efectos.muere) entorno.matarDeNoche(efectos.muere, personaje);
    if (efectos.grimorio) entorno.enviarGrimorio(jugador.id);
    if (efectos.nuevoImp) this.impQueMuere = jugador.id;
  }

  /** Le manda lo que diga el resultado. Contestado con «Entendido», ya está: lo siguiente de su cola. */
  private enviar(jugadorId: string, { previos = [], opciones }: Resultado, respuesta: boolean): void {
    const { entorno, cola } = this.piezas;
    const mandar = (envio: EnvioDespertar) => (respuesta ? entorno.mandar(jugadorId, envio) : cola.entregar(jugadorId, { envio }));
    [...previos, ...(opciones[0] ? [opciones[0].envio] : [])].forEach(mandar);
    if (respuesta && opciones[0]?.envio.ficha === 'entendido') cola.alEntender(jugadorId);
  }

  /** El narrador manda lo revisado: se le manda y la fila queda hecha. */
  mandarRevisado(deQuien: DeQuien, envio: EnvioDespertar): void {
    this.piezas.cola.entregar(deQuien.asiento, { envio });
    this.piezas.turnos.guardar({ ...deQuien, estado: 'hecho', opciones: [] });
  }

  /**
   * El nuevo Imp: su ficha pasa a ser la del Imp y se le despierta para decírselo (no
   * despierta por su habilidad). Devuelve el error, si lo hay.
   */
  elegirNuevoImp(jugadorId: string): string | null {
    if (!this.impQueMuere) return 'No hay que elegir un nuevo Imp.';
    if (jugadorId === this.impQueMuere) return 'Elige a otro jugador.';
    this.piezas.entorno.cambiarPersonaje(jugadorId, 'imp');
    const error = this.piezas.entorno.despertar(jugadorId);
    if (error) return error;
    this.piezas.cola.entregar(jugadorId, { envio: tarjeta('tuEres', { personajes: ['imp'], alineamiento: 'malvado' }), porOtros: true });
    this.impQueMuere = null;
    return null;
  }
}
