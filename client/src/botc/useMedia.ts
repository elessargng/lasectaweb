import { useSyncExternalStore } from 'react';

/** Si se cumple una consulta de medios de CSS («(pointer: coarse)», «(width < 64rem)»), y se entera si cambia. */
export function useMedia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const medios = window.matchMedia(consulta);
      medios.addEventListener('change', avisar);
      return () => medios.removeEventListener('change', avisar);
    },
    () => window.matchMedia(consulta).matches,
  );
}

/** Pantalla táctil (el dedo, no el ratón): lo que se toca tiene que ser más grande. */
export const TACTIL = '(pointer: coarse)';
/** Más estrecha que el corte `lg` de la sala: todo va en una columna, la plaza debajo. */
export const ESTRECHA = '(width < 64rem)';
