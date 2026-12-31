import type { PersonajeGuardadoDto } from '../../../dto/catalogo/PersonajeGuardadoDto';

/** Las columnas de la tabla personajes, en orden (el id, la primera). */
export const COLUMNAS_PERSONAJE = [
  'id', 'nombre', 'tipo', 'edicion', 'habilidad', 'recordatorios', 'recordatoriosGlobales',
  'primeraNocheOrden', 'primeraNocheRecordatorio', 'otrasNochesOrden', 'otrasNochesRecordatorio',
  'preparacion', 'especial', 'icono', 'iconoOrigen', 'iconoBueno', 'iconoBuenoOrigen', 'iconoMalvado', 'iconoMalvadoOrigen',
  'sincronizadoEn',
] as const;

/** Una fila de personajes: el personaje con las noches en columnas sueltas y preparacion en 0 o 1. */
export type FilaPersonaje = Omit<PersonajeGuardadoDto, 'primeraNoche' | 'otrasNoches' | 'preparacion'> & {
  primeraNocheOrden: number | null;
  primeraNocheRecordatorio: string | null;
  otrasNochesOrden: number | null;
  otrasNochesRecordatorio: string | null;
  preparacion: number;
};

/** Los personajes, de fila a DTO y de DTO a fila. */
export class PersonajeFilas {
  aDto({ primeraNocheOrden, primeraNocheRecordatorio, otrasNochesOrden, otrasNochesRecordatorio, preparacion, ...resto }: FilaPersonaje): PersonajeGuardadoDto {
    return {
      ...resto,
      primeraNoche: { orden: primeraNocheOrden, recordatorio: primeraNocheRecordatorio },
      otrasNoches: { orden: otrasNochesOrden, recordatorio: otrasNochesRecordatorio },
      preparacion: !!preparacion,
    };
  }

  aFila({ primeraNoche, otrasNoches, preparacion, ...resto }: PersonajeGuardadoDto): FilaPersonaje {
    return {
      ...resto,
      primeraNocheOrden: primeraNoche.orden,
      primeraNocheRecordatorio: primeraNoche.recordatorio,
      otrasNochesOrden: otrasNoches.orden,
      otrasNochesRecordatorio: otrasNoches.recordatorio,
      preparacion: preparacion ? 1 : 0,
    };
  }
}
