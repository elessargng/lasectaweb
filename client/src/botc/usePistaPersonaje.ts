import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';
import type { PersonajeMostrado } from './guiones';

/** Lo que dura la pista tras tocar un personaje en una pantalla táctil (ms). */
const DURACION_TOQUE = 4000;

/**
 * La pista del personaje (PistaPersonaje) en una lista de botones: sale al pasar
 * el ratón por uno, al llegarle el foco con el teclado o, en pantallas táctiles,
 * al tocarlo (unos segundos, o hasta tocar en otro sitio). Devuelve la pista que
 * se ve y los manejadores que lleva el botón de cada personaje.
 */
export function usePistaPersonaje() {
  const [pista, setPista] = useState<{ personaje: PersonajeMostrado; ancla: HTMLElement } | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!pista) return;
    // Tocar fuera (o desplazar la lista) la quita
    const quitar = (e: Event) => !pista.ancla.contains(e.target as Node) && setPista(null);
    document.addEventListener('pointerdown', quitar, true);
    return () => document.removeEventListener('pointerdown', quitar, true);
  }, [pista]);
  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  const propsDe = (personaje: PersonajeMostrado) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => e.pointerType === 'mouse' && setPista({ personaje, ancla: e.currentTarget }),
    onPointerLeave: (e: PointerEvent<HTMLElement>) => e.pointerType === 'mouse' && setPista(null),
    onFocus: (e: FocusEvent<HTMLElement>) => e.currentTarget.matches(':focus-visible') && setPista({ personaje, ancla: e.currentTarget }),
    onBlur: () => setPista(null),
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse') return;
      setPista({ personaje, ancla: e.currentTarget });
      window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => setPista(null), DURACION_TOQUE);
    },
  });
  return { pista, propsDe };
}
