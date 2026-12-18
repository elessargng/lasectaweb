import type { TraduccionPersonajeDto } from '../../../dto/catalogo/TraduccionPersonajeDto';

/** Las columnas de una traducción, sin el idioma ni el género (el personaje, la primera). */
export const COLUMNAS_TRADUCCION = [
  'personajeId', 'nombre', 'habilidad', 'recordatorios', 'recordatoriosGlobales', 'primeraNocheRecordatorio', 'otrasNochesRecordatorio',
] as const;

/** Una fila de traducciones_personajes (sin el idioma ni el género): los recordatorios de las noches con otro nombre. */
export type FilaTraduccion = Omit<TraduccionPersonajeDto, 'recordatorioPrimeraNoche' | 'recordatorioOtrasNoches'> & {
  primeraNocheRecordatorio: string | null;
  otrasNochesRecordatorio: string | null;
};

/** Las traducciones, de fila a DTO y de DTO a fila. */
export class TraduccionFilas {
  aDto({ primeraNocheRecordatorio, otrasNochesRecordatorio, ...resto }: FilaTraduccion): TraduccionPersonajeDto {
    return { ...resto, recordatorioPrimeraNoche: primeraNocheRecordatorio, recordatorioOtrasNoches: otrasNochesRecordatorio };
  }

  aFila({ recordatorioPrimeraNoche, recordatorioOtrasNoches, ...resto }: TraduccionPersonajeDto): FilaTraduccion {
    return { ...resto, primeraNocheRecordatorio: recordatorioPrimeraNoche, otrasNochesRecordatorio: recordatorioOtrasNoches };
  }
}
