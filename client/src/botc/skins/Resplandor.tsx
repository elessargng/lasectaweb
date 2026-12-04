import { createPortal } from 'react-dom';
import { rgbDe } from './paleta';

interface ResplandorProps {
  color: string;
  /** 0–1: cuánto se tiñe el fondo. */
  intensidad: number;
  /** Late despacio (si no está quieto). */
  latido: boolean;
  /** Menos movimiento o sin efectos animados: fijo. */
  quieto: boolean;
}

/**
 * El resplandor de una skin: un velo de color sobre el fondo, más fuerte en el centro
 * (el brillo verde de Doom), fijo o latiendo despacio (un ciclo de 6 s, sin destellos).
 * Por detrás de la plaza, como el cielo. Decorativo: fuera del árbol de accesibilidad.
 */
const Resplandor = ({ color, intensidad, latido, quieto }: ResplandorProps) => {
  const rgb = rgbDe(color);
  const i = Math.max(0, Math.min(1, intensidad));
  return createPortal(
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-1 ${latido && !quieto ? 'sala-resplandor-latido' : ''}`}
      style={{
        background: `radial-gradient(ellipse at 50% 55%, rgba(${rgb}, ${i * 0.55}) 0%, rgba(${rgb}, ${i * 0.25}) 45%, rgba(${rgb}, ${i * 0.08}) 80%)`,
        mixBlendMode: 'screen',
      }}
    />,
    document.body,
  );
};

export default Resplandor;
