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

/** Los colores de siempre de la sala (los de botc.css): lo que se ve si la skin no cambia ese color. */
export const PALETA_DE_SERIE: Record<ColorSkin, string> = {
  fondo: '#0b0914',
  superficie: '#13101f',
  superficieAlta: '#1c1830',
  superficieMaxima: '#262040',
  texto: '#ebe2cc',
  textoTenue: '#aba18c',
  borde: '#3a3246',
  acento: '#d4af6a',
  acentoClaro: '#ecd29a',
  acentoOscuro: '#9c7536',
  contenedor: '#2a2150',
  grimorio: '#4b3c86',
  grimorioClaro: '#a596e6',
  grimorioHondo: '#1d1638',
  peligro: '#9e1b25',
  peligroClaro: '#d4434c',
  peligroHondo: '#4a0d13',
  peligroPalido: '#f0a0a5',
  bueno: '#4f8fd1',
  buenoClaro: '#8dbbec',
};

/** El contraste (WCAG, de 1 a 21) entre dos colores #rrggbb, como lo mide el servidor. */
export function contraste(a: string, b: string): number {
  const luminancia = (hex: string) =>
    [1, 3, 5]
      .map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      })
      .reduce((l, c, i) => l + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * Lo que no se lee de una paleta (el texto tiene que tener contraste AA, 4,5, sobre
 * el fondo y sobre las superficies, también el tenue): los mismos pares que comprueba
 * el servidor. Vacío si todo se lee.
 */
export function problemasDeContraste(paleta: Partial<Record<ColorSkin, string>>): { texto: ColorSkin; mensaje: string }[] {
  const p = { ...PALETA_DE_SERIE, ...paleta };
  const pares: [ColorSkin, ColorSkin, string][] = [
    ['texto', 'fondo', 'El texto sobre el fondo'],
    ['texto', 'superficie', 'El texto sobre los paneles'],
    ['textoTenue', 'superficie', 'El texto tenue sobre los paneles'],
  ];
  return pares.flatMap(([t, f, que]) => {
    const c = contraste(p[t], p[f]);
    return c < 4.5 ? [{ texto: t, mensaje: `${que} no se lee bien (contraste ${c.toFixed(1).replace('.', ',')}; hace falta al menos 4,5).` }] : [];
  });
}
