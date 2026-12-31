import type { VentanasSkinDto } from '../../dto/skins/VentanasSkinDto';
import { exigirContraste } from './lectura';
import { TIPOS_REPARTO_SKIN } from './partesDeVentanas';

/** Un texto, su fondo y cómo se le llama si no se lee. */
type Par = [string | undefined, string | undefined, string];

const delReparto = (v: VentanasSkinDto): Par[] => [
  [v.reparto?.vivos?.texto, v.reparto?.vivos?.fondo, 'El texto de los vivos'],
  [v.reparto?.titulo?.color, v.marco?.fondo, 'El título del reparto'],
  ...TIPOS_REPARTO_SKIN.map((t): Par => [v.reparto?.tipos?.[t]?.tinta, v.marco?.fondo, `El nombre de los ${t}`]),
];

const delPanel = (v: VentanasSkinDto): Par[] => [
  [v.panel?.barra?.textoActiva, v.panel?.barra?.activa, 'El texto de la pestaña elegida'],
  [v.panel?.barra?.texto, v.panel?.barra?.fondo, 'El texto de la barra'],
  [v.panel?.contador?.texto, v.panel?.contador?.fondo, 'El texto de los contadores'],
];

const delChat = (v: VentanasSkinDto): Par[] => [
  [v.chat?.canal?.texto, v.chat?.canal?.fondo, 'El texto de la conversación elegida'],
  [v.chat?.burbuja?.texto, v.chat?.burbuja?.fondo, 'El texto de las burbujas'],
  [v.chat?.propia?.texto, v.chat?.propia?.fondo, 'El texto de las burbujas propias'],
  [v.chat?.titulo?.color, v.marco?.fondo, 'El título del chat'],
];

/** El título lleva contorno del color del borde: se lee sobre él (sin borde, sobre el fondo). */
const deLaCartela = (v: VentanasSkinDto): Par[] => [
  [v.cartela?.version?.texto, v.cartela?.version?.fondo, 'El texto de la versión del guion'],
  [v.cartela?.autor?.color, v.cartela?.fondo, 'El autor del guion'],
  [v.cartela?.titulo?.color, v.cartela?.borde ?? v.cartela?.fondo, 'El título del guion'],
];

/** Lo que tiene que leerse sobre su fondo (cuando la skin dice los dos). */
export function comprobarContrastes(v: VentanasSkinDto): void {
  const pares = [...delReparto(v), ...delPanel(v), ...delChat(v), ...deLaCartela(v)];
  for (const [texto, fondo, que] of pares) exigirContraste(texto, fondo, que);
}
