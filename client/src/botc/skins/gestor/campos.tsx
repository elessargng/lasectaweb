import { useId, useRef, useState, type ReactNode } from 'react';
import { urlDelServidor } from '../../../utils/api';
import { subirRecursoSkin, type RecursoSkin } from './api';

/** Las clases de los controles del gestor (como los formularios de la web), con el foco visible. */
export const CLASE_CONTROL =
  'bg-surface border border-outline-ghost rounded px-3 py-2 text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main focus:border-theme-main transition-colors';
export const CLASE_BOTON_PEQUENO =
  'font-ui text-xs uppercase tracking-wider px-2.5 py-1.5 rounded border border-outline-ghost text-on-surface hover:border-theme-main focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main disabled:opacity-50';

/** Un grupo del formulario (fieldset con su leyenda). */
export const Grupo = ({ leyenda, children, ayuda }: { leyenda: string; children: ReactNode; ayuda?: string }) => (
  <fieldset className="border border-outline-ghost rounded p-4 flex flex-col gap-4">
    <legend className="font-ui text-sm uppercase tracking-wider text-theme-main px-2">{leyenda}</legend>
    {ayuda && <p className="text-sm text-on-surface-muted -mt-2">{ayuda}</p>}
    {children}
  </fieldset>
);

/**
 * Un color de la skin. Sin valor, se ve el de siempre (`deSerie`) y se dice; con
 * valor, «Restablecer» lo quita. `invalido` y `describe` marcan un error (contraste).
 */
export const CampoColor = ({
  etiqueta,
  valor,
  deSerie,
  onCambio,
  invalido,
  describe,
}: {
  etiqueta: string;
  valor: string | undefined;
  deSerie: string;
  onCambio: (v: string | undefined) => void;
  invalido?: boolean;
  describe?: string;
}) => {
  const id = useId();
  const estado = `${id}-estado`;
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <input
        id={id}
        type="color"
        value={valor ?? deSerie}
        onChange={(e) => onCambio(e.target.value)}
        aria-invalid={invalido || undefined}
        aria-describedby={[estado, describe].filter(Boolean).join(' ')}
        className={`h-9 w-12 cursor-pointer rounded border bg-surface p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main ${invalido ? 'border-blood-bright' : 'border-outline-ghost'}`}
      />
      <label htmlFor={id} className="text-sm text-on-surface min-w-0 flex-1">
        {etiqueta}
      </label>
      <span id={estado} className="text-xs text-on-surface-muted">
        {valor ? valor : 'Como siempre'}
      </span>
      {valor && (
        <button type="button" className={CLASE_BOTON_PEQUENO} onClick={() => onCambio(undefined)} aria-label={`Restablecer ${etiqueta.toLowerCase()}`}>
          Restablecer
        </button>
      )}
    </div>
  );
};

/** Un número con deslizador (en %, de 0 a 1 por dentro). */
export const CampoPorcentaje = ({
  etiqueta,
  valor,
  onCambio,
}: {
  etiqueta: string;
  valor: number;
  onCambio: (v: number) => void;
}) => {
  const id = useId();
  const pct = Math.round(valor * 100);
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <label htmlFor={id} className="text-sm text-on-surface min-w-40">
        {etiqueta}
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        aria-valuetext={`${pct} %`}
        onChange={(e) => onCambio(Number(e.target.value) / 100)}
        className="flex-1 accent-theme-main focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main"
      />
      <span className="text-xs text-on-surface-muted w-12 text-right" aria-hidden="true">
        {pct} %
      </span>
    </div>
  );
};

/** Qué se puede subir en cada clase de archivo. */
const ACEPTA: Record<RecursoSkin['tipo'], string> = {
  imagen: 'image/jpeg,image/png,image/webp,image/gif',
  video: 'video/mp4,video/webm',
  audio: 'audio/mpeg,audio/ogg,.mp3,.ogg',
  fuente: '.woff2,.ttf,.otf',
};

/**
 * Un archivo de la skin: se sube al elegirlo (el servidor lo comprueba por su
 * contenido) y se ve (imagen) o se escucha (sonido, con su reproductor). «Quitar» lo
 * deja como siempre. Si hay uno de siempre (`deSerie`), se ve o se escucha mientras no
 * se suba otro, y se puede descargar para hacer otro a partir de él.
 * Es un grupo con su nombre: el lector lo dice al entrar, y los botones son cortos.
 */
export const CampoArchivo = ({
  etiqueta,
  valor,
  deSerie,
  tipos,
  token,
  onCambio,
}: {
  etiqueta: string;
  valor: string | undefined;
  /** El archivo de siempre (de la web), si lo hay: para verlo, escucharlo y descargarlo. */
  deSerie?: string;
  tipos: RecursoSkin['tipo'][];
  token: string;
  onCambio: (url: string | undefined) => void;
}) => {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  const esImagen = !!valor && /\.(jpg|png|webp|gif)$/.test(valor);
  const esAudio = !!valor && /\.(mp3|ogg)$/.test(valor);
  const esVideo = !!valor && /\.(mp4|webm)$/.test(valor);
  // Lo que se ve o se escucha: el subido o, si no hay, el de siempre
  const mostrado = valor ? urlDelServidor(valor) : deSerie;
  const imagenMostrada = !!mostrado && /\.(jpg|png|webp|gif)$/.test(mostrado);
  const audioMostrado = !!mostrado && /\.(mp3|ogg)$/.test(mostrado);
  const deSerieEsAudio = !!deSerie && /\.(mp3|ogg)$/.test(deSerie);

  const subir = async (archivo: File | undefined) => {
    if (!archivo) return;
    setSubiendo(true);
    setError('');
    try {
      const r = await subirRecursoSkin(token, archivo);
      if (!tipos.includes(r.tipo)) {
        setError(`Aquí va ${tipos.map((t) => ({ imagen: 'una imagen', video: 'un vídeo', audio: 'un sonido', fuente: 'una fuente' })[t]).join(' o ')}.`);
      } else onCambio(r.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir el archivo.');
    } finally {
      setSubiendo(false);
      if (entrada.current) entrada.current.value = '';
    }
  };

  return (
    <div role="group" aria-labelledby={`${id}-nombre`} aria-describedby={`${id}-estado`} className="flex items-center gap-3 flex-wrap">
      {/* La miniatura: la de siempre, mientras no haya otra, se descarga al pincharla (para el lector, el enlace de texto) */}
      {imagenMostrada && !valor && deSerie ? (
        <a href={deSerie} download tabIndex={-1} aria-hidden="true" className="h-10 w-10 shrink-0 rounded border border-outline-ghost bg-background overflow-hidden">
          <img src={deSerie} alt="" className="h-full w-full object-cover" />
        </a>
      ) : !tipos.includes('imagen') ? null : (
        <span className="h-10 w-10 shrink-0 rounded border border-outline-ghost bg-background overflow-hidden flex items-center justify-center" aria-hidden="true">
          {imagenMostrada && <img src={mostrado} alt="" className="h-full w-full object-cover" />}
        </span>
      )}
      <span id={`${id}-nombre`} className="text-sm text-on-surface min-w-0 flex-1">
        {etiqueta}
      </span>
      <span id={`${id}-estado`} className="text-xs text-on-surface-muted" aria-live="polite">
        {subiendo ? 'Subiendo…' : valor ? (esVideo ? 'Vídeo subido' : esAudio ? 'Sonido subido' : esImagen ? 'Imagen subida' : 'Archivo subido') : 'Como siempre'}
      </span>
      <input ref={entrada} type="file" hidden accept={tipos.map((t) => ACEPTA[t]).join(',')} onChange={(e) => void subir(e.target.files?.[0])} />
      <button ref={boton} type="button" className={CLASE_BOTON_PEQUENO} disabled={subiendo} onClick={() => entrada.current?.click()}>
        {valor ? 'Cambiar' : 'Subir'}
      </button>
      {valor && (
        <button
          type="button"
          className={CLASE_BOTON_PEQUENO}
          onClick={() => {
            onCambio(undefined);
            boton.current?.focus();
          }}
        >
          Quitar
        </button>
      )}
      {deSerie && (
        <a href={deSerie} download className={`${CLASE_BOTON_PEQUENO} no-underline`}>
          {deSerieEsAudio ? 'Descargar el de siempre' : 'Descargar la de siempre'}
        </a>
      )}
      {audioMostrado && (
        // El reproductor del navegador (con teclado y lector): el subido o el de siempre
        // (Son efectos sin palabras —gong, votos, ambiente—: no hay nada que subtitular)
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <audio
          key={mostrado}
          controls
          preload="none"
          src={mostrado}
          aria-label={valor ? `Escuchar: ${etiqueta}` : `Escuchar el de siempre: ${etiqueta}`}
          className="basis-full h-9 [color-scheme:dark]"
        />
      )}
      {error && (
        <p role="alert" className="basis-full text-sm text-blood-bright">
          {error}
        </p>
      )}
    </div>
  );
};
