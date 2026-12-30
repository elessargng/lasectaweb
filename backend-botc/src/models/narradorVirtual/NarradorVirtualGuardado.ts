import type { EtapaNarradorVirtual, IdNarradorVirtual } from './narradores';
import type { FueraDeLaBolsa } from './preparacion';

/** Lo que se guarda del narrador virtual para retomarlo tras un reinicio (ver NarradorVirtualService.retomar). */
export interface NarradorVirtualGuardado {
  id: IdNarradorVirtual;
  /** La cuenta de quien lo añadió (null: un invitado, que no podrá quitarlo). */
  creador: string | null;
  guion: string;
  jugadores: number;
  etapa: EtapaNarradorVirtual;
  fuera: FueraDeLaBolsa[];
}
