import type { MensajeDespertar } from '../../../interfaces/botc/despertar/MensajeDespertar';

/** Lo que se manda en un despertar, sin quién, cuándo ni elección. */
export type EnvioDespertar = Omit<MensajeDespertar, 'id' | 'autor' | 'fase' | 'hora' | 'eleccion' | 'guiado' | 'porOtros'>;
