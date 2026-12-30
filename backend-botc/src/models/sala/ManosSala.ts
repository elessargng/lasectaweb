import type { EntradasSala } from './EntradasSala';
import { MANO_BAJADA } from './participante';
import { SALA_ESTILOS_MANO, type FormaMano } from './persona';

/** Las manos de los que están en la sala: quién la levanta, con qué forma y cómo se ve. No comprueba permisos. */
export class ManosSala {
  constructor(private readonly entradas: EntradasSala) {}

  /** Levanta (una o, con `dos`, las dos) o baja la mano de un jugador. */
  levantar(id: string, levantada: boolean, dos = false): void {
    const participante = this.entradas.participante(id);
    if (participante) Object.assign(participante, { manoLevantada: levantada, dosManos: levantada && dos });
  }

  /** Baja la mano de todos (al empezar una nominación o reiniciar su votación). */
  bajarTodas(): void {
    for (const { participante } of this.entradas.todas()) Object.assign(participante, MANO_BAJADA);
  }

  elegirForma(id: string, forma: FormaMano): void {
    const participante = this.entradas.participante(id);
    if (participante) participante.formaMano = forma;
  }

  /** Cómo se ve su mano para todos (su «skin»): uno de SALA_ESTILOS_MANO. Devuelve el error, si lo hay. */
  elegirEstilo(id: string, estilo: string): string | null {
    if (!SALA_ESTILOS_MANO.includes(estilo)) return 'Estilo de mano desconocido.';
    const participante = this.entradas.participante(id);
    if (participante) participante.estiloMano = estilo;
    return null;
  }
}
