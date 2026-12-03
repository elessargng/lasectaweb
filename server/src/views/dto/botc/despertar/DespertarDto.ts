import type { MensajeDespertar } from '../../../interfaces/botc/despertar/MensajeDespertar';

/**
 * Un despertar: lo que se dicen el narrador y un jugador (aunque no lo juegue
 * nadie). Se abre de noche y dura hasta limpiar el grimorio; se pueden tener
 * varios a la vez, uno por jugador. Cerrar su ventana es cosa de cada uno (en su
 * navegador): el despertar sigue. Solo lo reciben los narradores y quien juega a
 * ese jugador.
 */
export interface DespertarDto {
  jugador: string;
  mensajes: MensajeDespertar[];
}
