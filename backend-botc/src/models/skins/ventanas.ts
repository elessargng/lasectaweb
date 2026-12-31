import type { VentanasSkinDto } from '../../dto/skins/VentanasSkinDto';
import { comprobarContrastes } from './contrastesVentanas';
import { ARCHIVO_ICONO, ARCHIVO_IMAGEN, COLOR, GIRO, LETRA, parte, porClave, px, SI_NO, unaDe } from './formas';
import { FUENTE, ICONO, IMAGEN, pieza, type Archivo, type Pieza } from './lectura';
import { FORMAS_REPARTO, ICONOS_PANEL_SKIN, TIPOS_REPARTO_SKIN } from './partesDeVentanas';

export { FORMAS_REPARTO, ICONOS_PANEL_SKIN, TIPOS_REPARTO_SKIN } from './partesDeVentanas';

/**
 * Las ventanas de la sala que cambia una skin: el reparto de la partida, el panel
 * lateral (la barra de pestañas y el chat) y la cartela del título del guion. Cada parte se describe con sus campos y
 * cómo se lee cada uno; lo que no se conoce, no vale. Ver VentanasSkinDto.
 */

/** Las piezas de las ventanas que son archivos: sus fuentes, la imagen del marco y los iconos. */
export const PIEZAS_VENTANAS: Pieza[] = [
  pieza(['ventanas', 'fuentes', 'titulos'], 'ventanas/fuentes/titulos', FUENTE),
  pieza(['ventanas', 'fuentes', 'texto'], 'ventanas/fuentes/texto', FUENTE),
  pieza(['ventanas', 'marco', 'imagen'], 'ventanas/fondo', IMAGEN),
  ...TIPOS_REPARTO_SKIN.map((t) => pieza(['ventanas', 'reparto', 'tipos', t, 'icono'], `ventanas/iconos/${t}`, ICONO)),
  ...ICONOS_PANEL_SKIN.map((i) => pieza(['ventanas', 'panel', 'iconos', i], `ventanas/iconos/${i}`, ICONO)),
  pieza(['ventanas', 'chat', 'vacio', 'icono'], 'ventanas/iconos/chat-vacio', ICONO),
  pieza(['ventanas', 'chat', 'entrada', 'iconoEnviar'], 'ventanas/iconos/enviar', ICONO),
];

const TEXTO = parte({ tamano: ['el tamaño', px(12, 96)], color: ['el color', COLOR], sombra: ['la sombra', COLOR], giro: ['el giro', GIRO], mayusculas: ['las mayúsculas', SI_NO] });
const PEGATINA = parte({ fondo: ['el fondo', COLOR], texto: ['el texto', COLOR], giro: ['el giro', GIRO] });
const BURBUJA = parte({ fondo: ['el fondo', COLOR], texto: ['el texto', COLOR], borde: ['el borde', COLOR], radio: ['el radio', px(0, 30)], tamano: ['el tamaño', px(12, 24)] });

const MARCO = parte({
  fondo: ['el fondo', COLOR],
  imagen: ['la imagen', ARCHIVO_IMAGEN],
  trama: ['la trama', COLOR],
  borde: ['el borde', COLOR],
  grosor: ['el grosor', px(0, 12)],
  radio: ['el radio', px(0, 30)],
  sombra: ['la sombra', COLOR],
  filo: ['el filo', COLOR],
});

const REPARTO = parte({
  forma: ['la forma', unaDe(FORMAS_REPARTO)],
  titulo: ['el título', TEXTO],
  vivos: ['los vivos', PEGATINA],
  numero: ['el número', parte({ tamano: ['el tamaño', px(16, 120)], color: ['el color', COLOR] })],
  tipos: ['los tipos', porClave(TIPOS_REPARTO_SKIN, parte({ color: ['el color', COLOR], hondo: ['el hondo', COLOR], tinta: ['la tinta', COLOR], icono: ['el icono', ARCHIVO_ICONO] }))],
});

const PANEL = parte({
  barra: ['la barra', parte({ fondo: ['el fondo', COLOR], activa: ['la pestaña elegida', COLOR], textoActiva: ['el texto de la elegida', COLOR], texto: ['el texto', COLOR] })],
  iconos: ['los iconos', porClave(ICONOS_PANEL_SKIN, ARCHIVO_ICONO)],
  contador: ['los contadores', PEGATINA],
});

const CHAT = parte({
  titulo: ['el título', TEXTO],
  canal: ['la conversación elegida', PEGATINA],
  vacio: ['sin mensajes', parte({ icono: ['el icono', ARCHIVO_ICONO], estallido: ['el estallido', COLOR], tamano: ['el tamaño', px(14, 60)] })],
  burbuja: ['las burbujas', BURBUJA],
  propia: ['las burbujas propias', BURBUJA],
  entrada: ['el campo de escribir', parte({ fondo: ['el fondo', COLOR], borde: ['el borde', COLOR], enviar: ['el botón de enviar', COLOR], iconoEnviar: ['el icono de enviar', ARCHIVO_ICONO] })],
});

const CARTELA = parte({
  fondo: ['el fondo', COLOR],
  trama: ['la trama', COLOR],
  borde: ['el borde', COLOR],
  grosor: ['el grosor', px(0, 6)],
  sombra: ['la sombra', COLOR],
  giro: ['el giro', GIRO],
  // Cabe en la cabecera: no tan grande como los de las ventanas
  titulo: ['el título', parte({ tamano: ['el tamaño', px(14, 40)], color: ['el color', COLOR], sombra: ['la sombra', COLOR], giro: ['el giro', GIRO], mayusculas: ['las mayúsculas', SI_NO] })],
  version: ['la versión', PEGATINA],
  autor: ['el autor', parte({ color: ['el color', COLOR], giro: ['el giro', GIRO] })],
});

const VENTANAS = parte({
  fuentes: ['las fuentes', parte({ titulos: ['la de los títulos', LETRA], texto: ['la del texto', LETRA] })],
  marco: ['el marco', MARCO],
  reparto: ['el reparto', REPARTO],
  panel: ['el panel lateral', PANEL],
  chat: ['el chat', CHAT],
  cartela: ['la cartela del guion', CARTELA],
});

/** Las ventanas de una skin, limpias, o NoVale con el primer error. */
export function leerVentanas(v: unknown, recurso: Archivo): VentanasSkinDto | undefined {
  const ventanas = VENTANAS(v, 'Las ventanas', recurso) as VentanasSkinDto | undefined;
  if (ventanas) comprobarContrastes(ventanas);
  return ventanas;
}
