import type { ColorSkin } from './tipos';

/**
 * A qué variables de botc.css va cada color de una skin: su token (--color-x, el que
 * usan las clases de Tailwind) y, si lo tiene, su triplete (--x-rgb, para
 * rgba(var(--x-rgb), alfa)). Las --theme-* de las piezas compartidas salen de los tokens.
 */
export const VARIABLES_COLOR: Record<ColorSkin, { tokens: string[]; rgb?: string[] }> = {
  fondo: { tokens: ['--color-background'], rgb: ['--tinta-rgb'] },
  superficie: { tokens: ['--color-surface'], rgb: ['--surface-rgb'] },
  superficieAlta: { tokens: ['--color-surface-high'] },
  superficieMaxima: { tokens: ['--color-surface-highest'] },
  texto: { tokens: ['--color-on-surface', '--color-parchment'] },
  textoTenue: { tokens: ['--color-on-surface-muted'] },
  borde: { tokens: ['--color-outline-ghost'] },
  acento: { tokens: ['--color-theme-main', '--color-gold'], rgb: ['--gold-rgb'] },
  acentoClaro: { tokens: ['--color-gold-bright'], rgb: ['--gold-bright-rgb'] },
  acentoOscuro: { tokens: ['--color-gold-deep'], rgb: ['--gold-deep-rgb'] },
  contenedor: { tokens: ['--color-theme-container'] },
  grimorio: { tokens: ['--color-grimorio'], rgb: ['--grimorio-rgb', '--midnight-rgb'] },
  grimorioClaro: { tokens: ['--color-grimorio-bright'] },
  grimorioHondo: { tokens: ['--color-grimorio-deep'] },
  peligro: { tokens: ['--color-blood'], rgb: ['--blood-rgb'] },
  peligroClaro: { tokens: ['--color-blood-bright'], rgb: ['--blood-bright-rgb'] },
  peligroHondo: { tokens: ['--color-blood-deep'], rgb: ['--blood-deep-rgb'] },
  peligroPalido: { tokens: ['--color-blood-pale'] },
  bueno: { tokens: ['--color-good'], rgb: ['--good-rgb'] },
  buenoClaro: { tokens: ['--color-good-bright'], rgb: ['--good-bright-rgb'] },
};

/** «r, g, b» de un color #rrggbb. */
export const rgbDe = (hex: string): string =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

/** Las variables CSS (nombre → valor) de una paleta. */
export function variablesDePaleta(paleta: Partial<Record<ColorSkin, string>>): [string, string][] {
  return (Object.entries(paleta) as [ColorSkin, string][]).flatMap(([color, hex]) => {
    const destino = VARIABLES_COLOR[color];
    if (!destino || !/^#[0-9a-f]{6}$/i.test(hex)) return [];
    return [...destino.tokens.map((v) => [v, hex] as [string, string]), ...(destino.rgb ?? []).map((v) => [v, rgbDe(hex)] as [string, string])];
  });
}
