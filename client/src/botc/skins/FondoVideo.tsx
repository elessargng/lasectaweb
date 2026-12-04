import { createPortal } from 'react-dom';

interface FondoVideoProps {
  /** El vídeo (dirección completa). */
  src: string;
  /** Su fotograma fijo, si lo hay: se ve mientras carga y, quieto, en su lugar. */
  poster: string | null;
  /** Sin reproducir (menos movimiento o sin efectos animados): solo el primer fotograma o el póster. */
  quieto: boolean;
}

/**
 * El fondo de vídeo de una skin (una chimenea, una tormenta…): en bucle, sin sonido,
 * por detrás de todo, bajo el velo de tinta del fondo (body::after, con --sala-fondo
 * vacío mientras tanto). Es decoración: fuera del árbol de accesibilidad.
 */
const FondoVideo = ({ src, poster, quieto }: FondoVideoProps) =>
  createPortal(
    <video
      // Al cambiar entre quieto y no, otro vídeo (el autoplay solo cuenta al montarse)
      key={`${src}:${quieto}`}
      src={src}
      poster={poster ?? undefined}
      autoPlay={!quieto}
      loop
      muted
      playsInline
      preload={quieto && poster ? 'none' : 'auto'}
      aria-hidden="true"
      tabIndex={-1}
      className="pointer-events-none fixed inset-0 -z-3 h-full w-full object-cover"
    />,
    document.body,
  );

export default FondoVideo;
