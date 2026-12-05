/**
 * El motor de efectos de las skins: partículas configurables (forma, movimiento y luz)
 * y los efectos de serie, que son ajustes guardados de ese mismo motor. Aquí solo hay
 * datos y cálculo; lo dibuja CapaEfectos en un canvas, entre el fondo y la plaza.
 *
 * Fotosensibilidad: nada destella más de 3 veces por segundo (MAX_DESTELLOS_SEGUNDO),
 * y los relámpagos de la tormenta son un velo suave, como mucho uno cada pocos segundos.
 */

import type { EfectoSkin } from './tipos';

export type FormaParticula = 'punto' | 'brizna' | 'gota' | 'copo' | 'hoja' | 'humo' | 'chispa' | 'runa' | 'cristal' | 'murcielago' | 'imagen';

/** Una capa de un efecto propio para el motor: su imagen y cuánto gira (rad/s; negativo, al revés; 0, quieta). */
export interface CapaImagen {
  imagen: string;
  giro: number;
}

/** Un rango [mínimo, máximo]: cada partícula toma un valor al azar dentro. */
type Rango = [number, number];

export interface AjustesEfecto {
  forma: FormaParticula;
  /** Partículas con intensidad 1 en una pantalla de 1280×720 (con más pantalla, más). */
  cantidad: number;
  /** Tamaño en px. */
  tamano: Rango;
  /** Velocidad en px/s (y positiva: cae; negativa: sube). */
  vx: Rango;
  vy: Rango;
  /** Vaivén lateral (px de amplitud), como un copo que se mece. */
  deriva?: number;
  /** Remolino: cada partícula gira en un círculo de este radio (px) mientras avanza… */
  remolino?: number;
  /** …a esta velocidad (vueltas por segundo). */
  vueltas?: Rango;
  /** Giro sobre sí misma (rad/s, al azar en ±giro). */
  giro?: number;
  /** Vida en segundos: aparece, se apaga y vuelve a nacer en otro sitio. Sin vida, cruza la pantalla y vuelve a entrar. */
  vida?: Rango;
  /** Dónde nace: en toda la pantalla, arriba (y cae), abajo (y sube) o a ras del suelo. */
  zona: 'todo' | 'arriba' | 'abajo' | 'suelo';
  opacidad: Rango;
  /** Brilla: halo y mezcla aditiva (ascuas, luciérnagas, magia). */
  brillo?: boolean;
  /** Parpadeo (veces por segundo) de la luz, sin pasar de MAX_DESTELLOS_SEGUNDO. */
  parpadeo?: number;
  /** Destellos breves (chispazos): cuántos por segundo con intensidad 1; nunca más de MAX_DESTELLOS_SEGUNDO. */
  destellos?: number;
  /** Relámpagos: un velo claro muy suave cada tantos segundos (tormenta). */
  relampagos?: Rango;
  colores: string[];
  /** Las imágenes de un efecto propio (forma «imagen»), de abajo arriba, cada una con su giro. */
  capas?: CapaImagen[];
}

/** Por fotosensibilidad: ningún efecto destella más veces por segundo. */
export const MAX_DESTELLOS_SEGUNDO = 3;
/** Tope de partículas entre todas las capas, para no cargar el equipo. */
export const MAX_PARTICULAS = 450;

/** Los efectos de serie (los mismos nombres que EFECTOS_SKIN en backend-botc). */
export const EFECTOS: Record<string, AjustesEfecto> = {
  nieve: {
    forma: 'copo',
    cantidad: 140,
    tamano: [1.2, 3.6],
    vx: [-8, 8],
    vy: [25, 60],
    deriva: 18,
    zona: 'arriba',
    opacidad: [0.45, 0.95],
    colores: ['#ffffff', '#e6f0ff'],
  },
  lluvia: {
    forma: 'gota',
    cantidad: 220,
    tamano: [10, 22],
    vx: [-60, -40],
    vy: [700, 950],
    zona: 'arriba',
    opacidad: [0.18, 0.4],
    colores: ['#a9c4e8', '#d8e4f5'],
  },
  tormenta: {
    forma: 'gota',
    cantidad: 320,
    tamano: [14, 28],
    vx: [-220, -160],
    vy: [950, 1250],
    zona: 'arriba',
    opacidad: [0.2, 0.45],
    relampagos: [6, 14],
    colores: ['#a9c4e8', '#d8e4f5'],
  },
  niebla: {
    forma: 'humo',
    cantidad: 14,
    tamano: [220, 420],
    vx: [6, 18],
    vy: [-3, 3],
    vida: [14, 24],
    zona: 'todo',
    opacidad: [0.05, 0.12],
    colores: ['#c9cfd8', '#a8b0bc'],
  },
  ascuas: {
    forma: 'punto',
    cantidad: 70,
    tamano: [1.2, 3],
    vx: [-10, 10],
    vy: [-70, -30],
    deriva: 22,
    vida: [3, 7],
    zona: 'abajo',
    opacidad: [0.6, 1],
    brillo: true,
    parpadeo: 2,
    colores: ['#ff9a3c', '#ffcf5a', '#ff5a1f'],
  },
  luciernagas: {
    forma: 'punto',
    cantidad: 35,
    tamano: [1.6, 2.8],
    vx: [-12, 12],
    vy: [-12, 12],
    deriva: 30,
    vida: [5, 10],
    zona: 'todo',
    opacidad: [0.5, 1],
    brillo: true,
    parpadeo: 0.6,
    colores: ['#d8ff7a', '#f4ffb0'],
  },
  hojas: {
    forma: 'hoja',
    cantidad: 28,
    tamano: [7, 13],
    vx: [10, 40],
    vy: [35, 70],
    deriva: 40,
    giro: 2,
    zona: 'arriba',
    opacidad: [0.7, 0.95],
    colores: ['#c8641e', '#a8401a', '#d99a2b', '#7a3b12'],
  },
  petalos: {
    forma: 'hoja',
    cantidad: 40,
    tamano: [4, 8],
    vx: [15, 45],
    vy: [25, 55],
    deriva: 35,
    giro: 2.5,
    zona: 'arriba',
    opacidad: [0.65, 0.95],
    colores: ['#f7c6d9', '#f2a7c3', '#fde4ee'],
  },
  ceniza: {
    forma: 'copo',
    cantidad: 90,
    tamano: [1, 2.6],
    vx: [-6, 14],
    vy: [12, 32],
    deriva: 14,
    zona: 'arriba',
    opacidad: [0.3, 0.7],
    colores: ['#8a8580', '#5f5b57', '#b0aaa3'],
  },
  polvoDorado: {
    forma: 'punto',
    cantidad: 80,
    tamano: [0.8, 2.2],
    vx: [-6, 6],
    vy: [-14, -4],
    deriva: 16,
    vida: [4, 9],
    zona: 'todo',
    opacidad: [0.4, 0.95],
    brillo: true,
    parpadeo: 1,
    colores: ['#f2c46b', '#ffe3a1', '#c9a227'],
  },
  murcielagos: {
    forma: 'murcielago',
    cantidad: 7,
    tamano: [10, 18],
    vx: [70, 140],
    vy: [-20, 20],
    deriva: 30,
    zona: 'todo',
    opacidad: [0.7, 0.95],
    colores: ['#0b0a10', '#1a1622'],
  },
  // La magia de Doom: motas negras y verdes que suben en remolino; las verdes brillan
  polvoDoom: {
    forma: 'punto',
    cantidad: 160,
    tamano: [1, 3.2],
    vx: [-8, 8],
    vy: [-55, -20],
    remolino: 26,
    vueltas: [0.15, 0.45],
    vida: [4, 9],
    zona: 'abajo',
    opacidad: [0.55, 1],
    brillo: true,
    parpadeo: 0.8,
    colores: ['#2ee86b', '#7dffa8', '#050806', '#0d1a10'],
  },
  // Jirones negros que se arrastran por abajo
  humoOscuro: {
    forma: 'humo',
    cantidad: 18,
    tamano: [160, 320],
    vx: [-14, 14],
    vy: [-10, -2],
    vida: [8, 16],
    zona: 'suelo',
    opacidad: [0.18, 0.35],
    colores: ['#000000', '#07100a', '#10161a'],
  },
  // Sellos arcanos que aparecen, giran despacio y se apagan
  runas: {
    forma: 'runa',
    cantidad: 4,
    tamano: [40, 80],
    vx: [-2, 2],
    vy: [-4, -1],
    giro: 0.15,
    vida: [6, 11],
    zona: 'todo',
    opacidad: [0.18, 0.4],
    brillo: true,
    colores: ['#2ee86b', '#7dffa8'],
  },
  // Copos de nieve fractales que aparecen, giran despacio y se apagan (como los sellos)
  coposFractales: {
    forma: 'cristal',
    cantidad: 6,
    tamano: [28, 64],
    vx: [-3, 3],
    vy: [2, 7],
    giro: 0.18,
    vida: [7, 12],
    zona: 'todo',
    opacidad: [0.3, 0.55],
    brillo: true,
    colores: ['#ffffff', '#dff2ff', '#b9e1ff'],
  },
  // Arcos verdes breves: como mucho 3 por segundo
  chispazos: {
    forma: 'chispa',
    cantidad: 0,
    tamano: [40, 110],
    vx: [0, 0],
    vy: [0, 0],
    vida: [0.12, 0.22],
    zona: 'todo',
    opacidad: [0.6, 0.9],
    brillo: true,
    destellos: 1.5,
    colores: ['#7dffa8', '#2ee86b', '#d8ffe6'],
  },
};

/** Un número al azar en el rango. */
export const azar = ([a, b]: Rango): number => a + Math.random() * (b - a);

/** Los ajustes de un efecto de la skin con su intensidad (0–1) y sus colores, o null si no existe. */
export function ajustesDe({ efecto, colores, propio }: EfectoSkin): AjustesEfecto | null {
  if (efecto === 'propio') return propio?.capas.length ? ajustesPropio(propio) : null;
  const base = EFECTOS[efecto];
  if (!base) return null;
  return colores && colores.length > 0 ? { ...base, colores } : base;
}

/**
 * Los ajustes del motor para un efecto propio: aparecen y se apagan por toda la pantalla
 * (como los sellos), o cruzan en su dirección a su velocidad (con algo de azar).
 */
function ajustesPropio(p: NonNullable<EfectoSkin['propio']>): AjustesEfecto {
  const v = p.velocidad;
  const lado: Rango = [-v * 0.12, v * 0.12];
  const avance: Rango = [v * 0.7, v];
  const atras: Rango = [-v, -v * 0.7];
  const mov: Pick<AjustesEfecto, 'cantidad' | 'vx' | 'vy' | 'zona' | 'vida'> =
    p.movimiento === 'aparecer'
      ? { cantidad: 8, vx: [-2, 2], vy: [-3, 3], zona: 'todo', vida: [6, 11] }
      : p.movimiento === 'caer'
        ? { cantidad: 30, vx: lado, vy: avance, zona: 'arriba' }
        : p.movimiento === 'subir'
          ? { cantidad: 30, vx: lado, vy: atras, zona: 'todo' }
          : { cantidad: 30, vx: p.movimiento === 'derecha' ? avance : atras, vy: lado, zona: 'todo' };
  return {
    forma: 'imagen',
    ...mov,
    tamano: p.tamano,
    opacidad: [0.65, 1],
    brillo: p.brillo,
    // Con brillo, que sume luz (el color lo pone la imagen: «claro» para el motor)
    colores: ['#ffffff'],
    capas: p.capas.map((c) => ({
      imagen: c.imagen,
      giro: c.giro === 'no' ? 0 : ((c.vueltas ?? 6) / 60) * Math.PI * 2 * (c.giro === 'horario' ? 1 : -1),
    })),
  };
}

/** Cuántas partículas tiene una capa en una pantalla de ese tamaño. */
export function cuantas(ajustes: AjustesEfecto, intensidad: number, ancho: number, alto: number): number {
  const escala = Math.min(2.5, (ancho * alto) / (1280 * 720));
  return Math.round(ajustes.cantidad * Math.max(0, Math.min(1, intensidad)) * escala);
}

/** Destellos por segundo de una capa: nunca más de MAX_DESTELLOS_SEGUNDO. */
export function destellosPorSegundo(ajustes: AjustesEfecto, intensidad: number): number {
  return Math.min(MAX_DESTELLOS_SEGUNDO, (ajustes.destellos ?? 0) * Math.max(0, Math.min(1, intensidad)));
}

/** El parpadeo, también con el tope de fotosensibilidad. */
export function parpadeoSeguro(ajustes: AjustesEfecto): number {
  return Math.min(MAX_DESTELLOS_SEGUNDO, ajustes.parpadeo ?? 0);
}
