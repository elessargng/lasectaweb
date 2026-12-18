import { createContext, useContext } from 'react';
import { urlDelServidor } from '../../utils/api';
import { rgbDe } from './paleta';
import { TIPOS_REPARTO_SKIN, type DefinicionSkin, type VentanasSkin } from './tipos';

/**
 * Las ventanas que cambia una skin: el reparto de la partida, el panel lateral (la
 * barra de pestañas y el chat) y la cartela del título del guion en la cabecera. Cada valor va a una variable CSS con su ruta
 * (`reparto.titulo.tamano` → `--v-reparto-titulo-tamano: 40px`; los colores, también
 * con su triplete en `…-rgb`), y cada parte que trae la skin, a un atributo
 * (`data-v-reparto`…): botc.css solo cambia una parte si la skin la trae, así que sin
 * skin todo se queda como siempre. Los iconos van por VentanasSkinContexto.
 */

/** Lo que no son valores sino archivos (los iconos, por el contexto; las fuentes, por useAplicarSkin). */
const ARCHIVOS = ['fuentes', 'icono', 'iconos', 'iconoEnviar'];
const HEX = /^#[0-9a-f]{6}$/i;

/** Cómo se escribe cada número en CSS, por su nombre. */
const UNIDADES: Record<string, (v: number | boolean) => string> = {
  tamano: (v) => `${v}px`,
  grosor: (v) => `${v}px`,
  radio: (v) => `${v}px`,
  giro: (v) => `${v}deg`,
  mayusculas: (v) => (v ? 'uppercase' : 'none'),
};

function valoresDe(o: Record<string, unknown>, prefijo: string, v: [string, string][]): void {
  for (const [k, x] of Object.entries(o)) {
    const nombre = `${prefijo}-${k}`;
    if (ARCHIVOS.includes(k) || x === undefined || x === null) continue;
    if (typeof x === 'object') valoresDe(x as Record<string, unknown>, nombre, v);
    else if (k === 'imagen') v.push([nombre, `url("${urlDelServidor(String(x))}")`]);
    else if (typeof x === 'string' && HEX.test(x)) v.push([nombre, x], [`${nombre}-rgb`, rgbDe(x)]);
    else if (UNIDADES[k] && (typeof x === 'number' || typeof x === 'boolean')) v.push([nombre, UNIDADES[k](x)]);
  }
}

/** Las variables CSS de las ventanas (para <html> o el contenedor de una vista previa). */
export function variablesDeVentanas(d: DefinicionSkin | undefined): [string, string][] {
  const v: [string, string][] = [];
  if (d?.ventanas) valoresDe(d.ventanas as Record<string, unknown>, '--v', v);
  // La trama de puntos, solo si la hay (sin ella, transparente)
  if (d?.ventanas?.marco?.trama) v.push(['--v-marco-trama-alfa', '0.09']);
  if (d?.ventanas?.cartela?.trama) v.push(['--v-cartela-trama-alfa', '0.5']);
  return v;
}

/** Las partes de las ventanas que trae la skin, como atributos (data-v-marco, data-v-reparto…). */
export function atributosDeVentanas(d: DefinicionSkin | undefined): string[] {
  const v = d?.ventanas ?? {};
  return (['marco', 'reparto', 'panel', 'chat', 'cartela'] as const).filter((k) => v[k] && Object.keys(v[k]!).length).map((k) => `data-v-${k}`);
}

/** Los iconos de las ventanas que trae la skin (clave → ruta) y si el reparto va en tarjetas. */
export interface VentanasDeSkin {
  iconos: Record<string, string>;
  tarjeta: boolean;
}

export function ventanasDeSkin(v: VentanasSkin | undefined): VentanasDeSkin {
  const iconos: Record<string, string> = {};
  for (const t of TIPOS_REPARTO_SKIN) if (v?.reparto?.tipos?.[t]?.icono) iconos[t] = v.reparto.tipos[t]!.icono!;
  Object.assign(iconos, Object.fromEntries(Object.entries(v?.panel?.iconos ?? {}).filter(([, ruta]) => !!ruta)));
  if (v?.chat?.vacio?.icono) iconos['chat-vacio'] = v.chat.vacio.icono;
  if (v?.chat?.entrada?.iconoEnviar) iconos.enviar = v.chat.entrada.iconoEnviar;
  return { iconos, tarjeta: v?.reparto?.forma === 'tarjeta' };
}

export const VentanasSkinContexto = createContext<VentanasDeSkin>({ iconos: {}, tarjeta: false });
export const useVentanasSkin = () => useContext(VentanasSkinContexto);
