import { useEffect, useRef } from 'react';

/** Lo que tarda en subir el volumen al empezar (sin golpe). */
const FUNDIDO_MS = 2000;
/** Lo que tarda en apagarse al cambiar a otro (del de día al de noche, por ejemplo) o al quitarlo. */
const FUNDIDO_SALIDA_MS = 1500;

/**
 * El sonido de ambiente de una skin (lluvia, fuego, un zumbido…), en bucle. No se
 * dibuja nada. Los navegadores no dejan sonar hasta que se interactúa con la página:
 * si no puede empezar, lo vuelve a intentar con el primer clic o tecla. Entra
 * subiendo poco a poco, se calla con la pestaña oculta y, al cambiar a otro (el de la
 * otra fase) o quitarse, se apaga poco a poco mientras sube el nuevo. `volumen` (0–1) es el de la
 * skin por el que haya elegido cada uno en Preferencias > Sonido; cambia sin volver
 * a empezar.
 */
const SonidoAmbiente = ({ src, volumen }: { src: string; volumen: number }) => {
  const volumenRef = useRef(volumen);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** Hasta cuándo dura el fundido de entrada (mientras, el volumen lo pone él). */
  const fundidoHastaRef = useRef(0);

  useEffect(() => {
    volumenRef.current = volumen;
    if (audioRef.current && performance.now() >= fundidoHastaRef.current) audioRef.current.volume = volumen;
  }, [volumen]);

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.loop = true;
    audio.volume = 0;
    let fundido = 0;
    const subir = () => {
      const inicio = performance.now();
      fundidoHastaRef.current = inicio + FUNDIDO_MS;
      window.clearInterval(fundido);
      fundido = window.setInterval(() => {
        const t = Math.min(1, (performance.now() - inicio) / FUNDIDO_MS);
        audio.volume = volumenRef.current * t;
        if (t >= 1) window.clearInterval(fundido);
      }, 50);
    };
    const quitarEspera = () => {
      window.removeEventListener('pointerdown', tocar, true);
      window.removeEventListener('keydown', tocar, true);
    };
    function tocar() {
      if (document.hidden || !audio.paused) return;
      audio
        .play()
        .then(() => {
          quitarEspera();
          subir();
        })
        .catch(() => {});
    }
    const alCambiar = () => {
      if (document.hidden) audio.pause();
      else tocar();
    };
    window.addEventListener('pointerdown', tocar, true);
    window.addEventListener('keydown', tocar, true);
    document.addEventListener('visibilitychange', alCambiar);
    tocar();
    return () => {
      quitarEspera();
      document.removeEventListener('visibilitychange', alCambiar);
      window.clearInterval(fundido);
      audioRef.current = null;
      // Se apaga poco a poco (el nuevo, si hay, ya está subiendo) y luego se suelta
      const desde = audio.volume;
      const inicio = performance.now();
      const bajar = window.setInterval(() => {
        const t = Math.min(1, (performance.now() - inicio) / FUNDIDO_SALIDA_MS);
        audio.volume = desde * (1 - t);
        if (t >= 1 || audio.paused) {
          window.clearInterval(bajar);
          audio.pause();
          audio.removeAttribute('src');
        }
      }, 50);
    };
  }, [src]);

  return null;
};

export default SonidoAmbiente;
