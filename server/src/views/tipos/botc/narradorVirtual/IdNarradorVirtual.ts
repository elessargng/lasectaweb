/**
 * Los narradores virtuales: llevan la partida solos, sin una persona de narrador.
 * «Tonto y tú» elige siempre al azar.
 */
export const NARRADORES_VIRTUALES = [
  { id: 'tontoYTu', nombre: 'Tonto y tú', descripcion: 'Elige siempre al azar.', disponible: true, avatar: '/narradores/tonto-y-tu.webp' },
  { id: 'jarvis', nombre: 'Jarvis', descripcion: 'Decide con el modelo JEV.', disponible: true, avatar: '/narradores/jarvis.webp' },
] as const;

export type IdNarradorVirtual = (typeof NARRADORES_VIRTUALES)[number]['id'];
