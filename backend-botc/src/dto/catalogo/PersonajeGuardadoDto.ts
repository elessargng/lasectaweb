import type { PersonajeDto } from './PersonajeDto';

/** Lo que se guarda de un personaje además de sus datos: de dónde salieron sus iconos y cuándo. */
export interface PersonajeGuardadoDto extends PersonajeDto {
  iconoOrigen: string | null;
  iconoBuenoOrigen: string | null;
  iconoMalvadoOrigen: string | null;
  sincronizadoEn: string;
}
