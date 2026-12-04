/** Cuántos jugadores puede tener una partida con narrador virtual. */
export const JUGADORES_NARRADOR_VIRTUAL = { min: 5, max: 15 } as const;

/** El guion ya cargado en la sala, en lugar de uno de los predeterminados. */
export const GUION_DE_LA_SALA = 'sala';

/**
 * Los narradores virtuales: llevan la partida solos, sin una persona de narrador.
 * «Tonto y tú» elige siempre al azar.
 */
export const NARRADORES_VIRTUALES = [
  { id: 'tontoYTu', nombre: 'Tonto y tú', descripcion: 'Elige siempre al azar.', disponible: true, avatar: '/narradores/tonto-y-tu.webp' },
  { id: 'jarvis', nombre: 'Jarvis', descripcion: 'Decide con el modelo JEV.', disponible: true, avatar: '/narradores/jarvis.webp' },
] as const;
