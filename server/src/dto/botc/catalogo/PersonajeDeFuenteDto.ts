import type { PersonajeDto } from './PersonajeDto';

/** Un personaje tal como lo da una fuente (sin las copias locales de los iconos). */
export interface PersonajeDeFuenteDto extends Omit<PersonajeDto, 'icono' | 'iconoBueno' | 'iconoMalvado'> {
  /** Direcciones de los iconos en la fuente (las mismas reglas que en PersonajeDto). */
  iconoOrigen: string | null;
  iconoBuenoOrigen: string | null;
  iconoMalvadoOrigen: string | null;
}
