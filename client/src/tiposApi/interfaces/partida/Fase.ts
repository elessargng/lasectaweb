/** En qué momento está la partida: la preparación y, después, noche 1, día 1, noche 2… */
export interface Fase {
  momento: 'preparacion' | 'noche' | 'dia';
  /** Número de la noche o del día (0 en la preparación). */
  numero: number;
  /** Veces que se ha limpiado el grimorio. */
  reinicios: number;
}
