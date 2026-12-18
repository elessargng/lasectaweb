import { urlDelServidor } from '../../utils/api';
import type { IconoSala } from '../IconosJuego';
import { useVentanasSkin } from './ventanas';

interface IconoVentanaProps {
  /** Qué icono es (aldeanos, mensajes, chat-vacio, enviar…: ver ventanasDeSkin). */
  clave: string;
  /** El de siempre, si la skin no trae uno (sin él, nada). */
  Respaldo?: IconoSala;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/**
 * Un icono de las ventanas: el de la skin, si trae uno, o el de siempre. El de la skin
 * se pinta como máscara, del color del texto (como los de lucide); es decoración, así
 * que el lector no lo lee (el nombre lo pone quien lo lleva).
 */
const IconoVentana = ({ clave, Respaldo, size = 20, strokeWidth, className = '' }: IconoVentanaProps) => {
  const ruta = useVentanasSkin().iconos[clave];
  if (!ruta) return Respaldo ? <Respaldo size={size} strokeWidth={strokeWidth} className={className} /> : null;
  const mascara = `url("${urlDelServidor(ruta)}") center / contain no-repeat`;
  return <span aria-hidden="true" className={`sala-icono-skin ${className}`} style={{ display: 'inline-block', flexShrink: 0, backgroundColor: 'currentColor', width: size, height: size, mask: mascara, WebkitMask: mascara }} />;
};

export default IconoVentana;
