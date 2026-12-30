import type { AvisoHabilidad } from '../partida/despertar';
import {
  EligeYMarca,
  listo,
  OK,
  revisar,
  sinEfectos,
  type ContextoNoche,
  type Resultado,
} from '../partida/habilidades/HabilidadNocturna';
import type { Jugador } from '../partida/Jugador';
import { desenlaceDespertar } from './Objetivo';
import type { DefinicionPersonaje } from './DefinicionPersonaje';

/**
 * El Imp: mata al elegido (su «Dead» y la muerte pendiente), o a quien le llegue
 * (ver Objetivo): puede no llegarle a nadie, y con varios desenlaces decide el
 * narrador. Si se elige a sí mismo, muere y el narrador dice quién es el nuevo Imp.
 */
export class Imp extends EligeYMarca {
  constructor() {
    super('imp', 'Dead', { puedeElegirse: true });
  }

  protected marcar(ctx: ContextoNoche, jugador: Jugador, elegido: Jugador, avisos: AvisoHabilidad[]): Resultado {
    const suMuerte = { asiento: elegido.id, texto: this.recordatorio };
    if (elegido.id === jugador.id) return listo(OK, { ...sinEfectos(), recordatorios: [suMuerte], muere: elegido.id, nuevoImp: true }, avisos);
    if (elegido.muerto) return listo(OK, sinEfectos(), avisos);
    const desenlaces = ctx.objetivo(elegido).recibe({ origen: 'demonio', personaje: this.personaje, efecto: 'matar' });
    if (desenlaces.length > 1) return revisar([{ envio: OK, registros: [] }], [...avisos, { tipo: 'desenlaces', jugador: elegido.id, desenlaces: desenlaces.map(desenlaceDespertar) }]);
    const [{ a, gasta }] = desenlaces;
    const recordatorios = [...(a ? [{ asiento: a.id, texto: this.recordatorio }] : []), ...(gasta ? [gasta] : [])];
    return listo(OK, { ...sinEfectos(), recordatorios, muere: a?.id ?? null }, a ? avisos : [...avisos, { tipo: 'protegido', jugador: elegido.id }]);
  }
}
const deNoche = new Imp();

export const imp: DefinicionPersonaje = { deNoche };
