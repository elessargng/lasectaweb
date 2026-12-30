import type { GuionResueltoDto } from '../../../dto/catalogo/GuionResueltoDto';
import type { CambiosAjustesDto } from '../../../dto/sala/CambiosAjustesDto';
import { TIPOS_NPC, type TipoPersonaje } from '../../catalogo/TipoPersonaje';
import { cambiosNoValen } from '../Configuracion';
import type { Partida } from '../Partida';
import { NPC_GARDENER } from '../personajesEspeciales';
import type { EntornoPartida } from '../tiposPartida';

type Piezas = Pick<Partida, 'guion' | 'configuracion' | 'bolsa' | 'npcs' | 'entregas' | 'faroles' | 'reinicio'>;

/** Lo que se prepara antes de jugar: el guion, los NPCs, los ajustes y el reparto. */
export class Preparativos {
  constructor(
    private readonly p: Piezas,
    private readonly entorno: Pick<EntornoPartida, 'hayNarradorVirtual'>,
  ) {}

  /**
   * Cambia el guion de la sala. Es otra partida: antes se limpia el grimorio
   * (fichas, bolsa, faroles, registro, fase…, ver ReinicioDeLaPartida). Si el guion trae
   * su imagen de fondo, es la de la sala (luego se puede cambiar). La bolsa, los
   * faroles y los NPCs eran de los personajes del otro guion; los legendarios y
   * lóricos que trae el guion, en juego desde el principio.
   */
  cambiarGuion(guion: GuionResueltoDto): void {
    this.p.reinicio.limpiarGrimorio();
    this.p.guion.cambiar(guion);
    if (guion.fondo) this.p.configuracion.cambiar({ fondo: guion.fondo });
    this.p.bolsa.vaciar();
    this.p.npcs.alCambiarGuion();
    this.p.entregas.retenerFichas(false);
    this.p.faroles.vaciar();
  }

  /**
   * Pone en juego un NPC (un legendario o un lórico, del guion o del catálogo), o lo
   * quita si ya estaba. Sin el Gardener ya no hay nada que retener: los personajes
   * se entregan (como estén ahora). Devuelve el error, si lo hay.
   */
  alternarNpc(personajeId: string): string | null {
    const personaje = this.p.guion.personaje(personajeId);
    if (!personaje) return 'Ese personaje no existe.';
    if (!TIPOS_NPC.includes(personaje.tipo as TipoPersonaje)) return 'Como NPC solo van legendarios y lóricos.';
    this.p.npcs.alternar(personaje.id);
    if (this.p.entregas.fichasRetenidas() && !this.p.npcs.activo(NPC_GARDENER)) this.p.entregas.entregarFichas();
    return null;
  }

  /** El personaje bueno que nombra el Storm Catcher (un aldeano o un forastero), o null. Devuelve el error, si lo hay. */
  nombrarStormcatcher(personajeId: string | null): string | null {
    const tipo = personajeId === null ? null : this.p.guion.personaje(personajeId)?.tipo;
    if (personajeId !== null && tipo !== 'townsfolk' && tipo !== 'outsider') return 'El Storm Catcher nombra un personaje bueno (aldeano o forastero).';
    this.p.npcs.nombrarStormcatcher(personajeId);
    return null;
  }

  /**
   * Cambia los ajustes de la partida (ver cambiosNoValen). Con narrador virtual, los
   * jugadores siempre tienen su grimorio. Devuelve el error, si lo hay.
   */
  configurar(cambios: CambiosAjustesDto): string | null {
    const error = cambiosNoValen(cambios);
    if (error) return error;
    if (cambios.grimorioJugadores === false && this.entorno.hayNarradorVirtual()) return 'Con narrador virtual, los jugadores siempre tienen su grimorio.';
    this.p.configuracion.cambiar(cambios);
    return null;
  }

  /**
   * Reparte al azar los personajes de la bolsa entre los asientos que no llevan
   * viajero (tiene que haber en la bolsa tantos como esos asientos). Con el
   * Gardener, los jugadores no los ven hasta que el narrador los entregue.
   * Devuelve el error, si lo hay.
   */
  repartirPersonajes(): string | null {
    const hacen = this.p.bolsa.reparto.fichasParaRepartir();
    const hay = this.p.bolsa.fichas().length;
    if (hacen === 0) return 'No hay asientos a los que repartir.';
    if (hay !== hacen) return `En la bolsa tiene que haber ${hacen} personajes y hay ${hay}.`;
    this.p.bolsa.reparto.repartir();
    if (this.p.npcs.activo(NPC_GARDENER)) this.p.entregas.retenerFichas(true);
    else this.p.entregas.entregarFichas();
    return null;
  }
}
