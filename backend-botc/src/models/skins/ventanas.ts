import type { VentanasSkinDto } from '../../dto/skins/VentanasSkinDto';
import { color, esObjeto, exigirContraste, FUENTE, fuente, ICONO, IMAGEN, NoVale, numero, opcional, pieza, sinVacios, type Archivo, type Pieza } from './lectura';

/**
 * Las ventanas de la sala que cambia una skin: el reparto de la partida, el panel
 * lateral (la barra de pestañas y el chat) y la cartela del título del guion. Cada parte se describe con sus campos y
 * cómo se lee cada uno; lo que no se conoce, no vale. Ver VentanasSkinDto.
 */

/** Los tipos del reparto (en el orden en que se ven). */
export const TIPOS_REPARTO_SKIN = ['aldeanos', 'forasteros', 'esbirros', 'demonios'] as const;
/** Las pestañas del panel lateral (las de la sala: client/src/botc/preferencias.ts) y el botón «Panel». */
export const ICONOS_PANEL_SKIN = ['mensajes', 'conversaciones', 'npcs', 'faroles', 'skin', 'panel'] as const;
export const FORMAS_REPARTO = ['arco', 'tarjeta'] as const;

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

/** Cómo se lee un campo: su valor, lo que se dice si no vale (`que`) y cómo se comprueban sus archivos. */
type Lector = (v: unknown, que: string, recurso: Archivo) => unknown;
/** Una parte: cada campo, con su nombre para los errores y cómo se lee. */
type Forma = Record<string, [string, Lector]>;

const COLOR: Lector = (v, que) => color(v, que);
const GIRO: Lector = (v, que) => numero(v, que, -5, 5);
const px = (min: number, max: number): Lector => (v, que) => numero(v, que, min, max);
const ARCHIVO_ICONO: Lector = (v, que, recurso) => recurso(v, que, ICONO);
const ARCHIVO_IMAGEN: Lector = (v, que, recurso) => recurso(v, que, IMAGEN);
const LETRA: Lector = (v, que, recurso) => fuente(v, que, recurso);

const SI_NO: Lector = (v, que) => {
  if (typeof v !== 'boolean') throw new NoVale(`${que}: sí o no.`);
  return v || undefined;
};

const unaDe = (opciones: readonly string[]): Lector => (v, que) => {
  if (!opciones.includes(v as string)) throw new NoVale(`${que}: tiene que ser una de estas: ${opciones.join(', ')}.`);
  return v;
};

/** Una parte con sus campos: cada uno, si viene, leído a su manera; sin los que faltan. */
const parte = (forma: Forma): Lector => (v, que, recurso) => {
  if (!esObjeto(v)) throw new NoVale(`${que}: no vale.`);
  const otro = Object.keys(v).find((k) => !(k in forma));
  if (otro) throw new NoVale(`${que}: no tiene «${otro}».`);
  const leidos = Object.entries(forma).map(([k, [nombre, leer]]) => [k, opcional(v[k], (x) => leer(x, `${que}, ${nombre}`, recurso))]);
  return sinVacios(Object.fromEntries(leidos));
};

/** Una parte con una entrada por clave conocida (un tipo, una pestaña), cada una leída igual. */
const porClave = (claves: readonly string[], leer: Lector): Lector => (v, que, recurso) =>
  parte(Object.fromEntries(claves.map((c) => [c, [`«${c}»`, leer]])))(v, que, recurso);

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

/** Lo que tiene que leerse sobre su fondo (cuando la skin dice los dos). */
function comprobarContrastes(v: VentanasSkinDto): void {
  const pares: [string | undefined, string | undefined, string][] = [
    [v.reparto?.vivos?.texto, v.reparto?.vivos?.fondo, 'El texto de los vivos'],
    [v.panel?.barra?.textoActiva, v.panel?.barra?.activa, 'El texto de la pestaña elegida'],
    [v.panel?.barra?.texto, v.panel?.barra?.fondo, 'El texto de la barra'],
    [v.panel?.contador?.texto, v.panel?.contador?.fondo, 'El texto de los contadores'],
    [v.chat?.canal?.texto, v.chat?.canal?.fondo, 'El texto de la conversación elegida'],
    [v.chat?.burbuja?.texto, v.chat?.burbuja?.fondo, 'El texto de las burbujas'],
    [v.chat?.propia?.texto, v.chat?.propia?.fondo, 'El texto de las burbujas propias'],
    [v.reparto?.titulo?.color, v.marco?.fondo, 'El título del reparto'],
    [v.chat?.titulo?.color, v.marco?.fondo, 'El título del chat'],
    [v.cartela?.version?.texto, v.cartela?.version?.fondo, 'El texto de la versión del guion'],
    [v.cartela?.autor?.color, v.cartela?.fondo, 'El autor del guion'],
    // El título lleva contorno del color del borde: se lee sobre él (sin borde, sobre el fondo)
    [v.cartela?.titulo?.color, v.cartela?.borde ?? v.cartela?.fondo, 'El título del guion'],
    ...TIPOS_REPARTO_SKIN.map((t): [string | undefined, string | undefined, string] => [v.reparto?.tipos?.[t]?.tinta, v.marco?.fondo, `El nombre de los ${t}`]),
  ];
  for (const [texto, fondo, que] of pares) exigirContraste(texto, fondo, que);
}

/** Las ventanas de una skin, limpias, o NoVale con el primer error. */
export function leerVentanas(v: unknown, recurso: Archivo): VentanasSkinDto | undefined {
  const ventanas = VENTANAS(v, 'Las ventanas', recurso) as VentanasSkinDto | undefined;
  if (ventanas) comprobarContrastes(ventanas);
  return ventanas;
}
