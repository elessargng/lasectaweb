import { useContext, useId, useRef, useState, type ReactNode } from 'react';
import { urlDelServidor } from '../../../utils/api';
import { subirArchivoSkin, type RecursoSkin } from './api';
import { EditorSkinContexto, type Heredado } from './contexto';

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
 * Un color de la skin. Sin valor propio, se ve el heredado (y de quién) o, si no hay, el
 * de siempre (`deSerie`); con valor, «Usar el heredado» (o «Restablecer») lo quita.
 * `invalido` y `describe` marcan un error (contraste).
 */
export const CampoColor = ({
  etiqueta,
  valor,
  heredado,
  deSerie,
  onCambio,
  invalido,
  describe,
}: {
  etiqueta: string;
  valor: string | undefined;
  heredado?: Heredado;
  deSerie?: string;
  onCambio: (v: string | undefined) => void;
  invalido?: boolean;
  describe?: string;
}) => {
  const id = useId();
  const estado = `${id}-estado`;
  const { soloLectura } = useContext(EditorSkinContexto);
  const quitar = heredado ? 'Usar el heredado' : 'Restablecer';
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <input
        id={id}
        type="color"
        value={valor ?? heredado?.valor ?? deSerie ?? '#000000'}
        disabled={soloLectura}
        onChange={(e) => onCambio(e.target.value)}
        aria-invalid={invalido || undefined}
        aria-describedby={[estado, describe].filter(Boolean).join(' ')}
        className={`h-9 w-12 cursor-pointer rounded border bg-surface p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main ${invalido ? 'border-blood-bright' : 'border-outline-ghost'}`}
      />
      <label htmlFor={id} className="text-sm text-on-surface min-w-0 flex-1">
        {etiqueta}
      </label>
      <span id={estado} className="text-xs text-on-surface-muted">
        {valor ? valor : heredado ? `${heredado.valor}, de ${heredado.de}` : 'Como siempre'}
      </span>
      {valor && !soloLectura && (
        <button type="button" className={CLASE_BOTON_PEQUENO} onClick={() => onCambio(undefined)} aria-label={`${quitar}: ${etiqueta.toLowerCase()}`}>
          {quitar}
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
 * contenido; al guardar la skin toma el nombre fijo de su pieza) y se ve (imagen) o se
 * escucha (sonido, con su reproductor). Sin uno propio, se ve o se escucha el heredado
 * (y se dice de quién) o, si no hay, el de siempre (`deSerie`); el original se puede
 * descargar para hacer otro a partir de él. «Usar el heredado» (o «Quitar») quita el propio.
 * Es un grupo con su nombre: el lector lo dice al entrar, y los botones son cortos.
 */
export const CampoArchivo = ({
  etiqueta,
  valor,
  heredado,
  deSerie,
  tipos,
  onCambio,
  conSvg = false,
}: {
  etiqueta: string;
  valor: string | undefined;
  /** El que hereda la skin, si hereda uno. */
  heredado?: Heredado;
  /** El de siempre de cada uno (de la web: la silla, la mano o el fondo que elige cada jugador), si no hereda ninguno. */
  deSerie?: string;
  tipos: RecursoSkin['tipo'][];
  onCambio: (url: string | undefined) => void;
  /** Un icono: también vale un SVG (sin scripts ni enlaces). */
  conSvg?: boolean;
}) => {
  const { token, idSkin, soloLectura } = useContext(EditorSkinContexto);
  const original = heredado ? urlDelServidor(heredado.valor) : deSerie;
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  // Las rutas llevan su versión detrás (?v=…): la extensión, sin ella
  const archivo = valor?.split('?')[0] ?? '';
  const esImagen = /\.(jpg|png|webp|gif|svg)$/.test(archivo);
  const esAudio = /\.(mp3|ogg)$/.test(archivo);
  const esVideo = /\.(mp4|webm)$/.test(archivo);
  // Lo que se ve o se escucha: el propio o, si no hay, el heredado o el de siempre
  const mostrado = valor ? urlDelServidor(valor) : original;
  const sinVersion = (u: string) => u.split('?')[0];
  const imagenMostrada = !!mostrado && /\.(jpg|png|webp|gif|svg)$/.test(sinVersion(mostrado));
  const audioMostrado = !!mostrado && /\.(mp3|ogg)$/.test(sinVersion(mostrado));

  const subir = async (archivo: File | undefined) => {
    if (!archivo) return;
    setSubiendo(true);
    setError('');
    try {
      const r = await subirArchivoSkin(token, idSkin, archivo);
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
      {/* La miniatura: la heredada o la de siempre, mientras no haya otra, se descarga al pincharla (para el lector, el enlace de texto) */}
      {imagenMostrada && !valor && original ? (
        <a href={original} download tabIndex={-1} aria-hidden="true" className="h-10 w-10 shrink-0 rounded border border-outline-ghost bg-background overflow-hidden">
          <img src={original} alt="" className="h-full w-full object-cover" />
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
        {subiendo
          ? 'Subiendo…'
          : valor
            ? esVideo
              ? 'Vídeo propio'
              : esAudio
                ? 'Sonido propio'
                : esImagen
                  ? 'Imagen propia'
                  : 'Archivo propio'
            : heredado
              ? `De ${heredado.de}`
              : 'Como siempre'}
      </span>
      {!soloLectura && (
        <>
          <input ref={entrada} type="file" hidden accept={[...tipos.map((t) => ACEPTA[t]), ...(conSvg ? ['image/svg+xml,.svg'] : [])].join(',')} onChange={(e) => void subir(e.target.files?.[0])} />
          <button ref={boton} type="button" className={CLASE_BOTON_PEQUENO} disabled={subiendo} onClick={() => entrada.current?.click()}>
            {valor ? 'Cambiar' : 'Subir'}
          </button>
        </>
      )}
      {valor && !soloLectura && (
        <button
          type="button"
          className={CLASE_BOTON_PEQUENO}
          onClick={() => {
            onCambio(undefined);
            boton.current?.focus();
          }}
        >
          {heredado ? 'Usar el heredado' : 'Quitar'}
        </button>
      )}
      {original && (
        <a href={original} download className={`${CLASE_BOTON_PEQUENO} no-underline`}>
          Descargar el original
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
          aria-label={valor ? `Escuchar: ${etiqueta}` : heredado ? `Escuchar el de ${heredado.de}: ${etiqueta}` : `Escuchar el de siempre: ${etiqueta}`}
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

/**
 * Un número de la skin (px o grados), con sus límites. Sin valor propio, se ve el
 * heredado (y de quién) o «Como siempre»; con valor, «Usar el heredado» (o
 * «Restablecer») lo quita.
 */
export const CampoNumero = ({
  etiqueta,
  valor,
  heredado,
  min,
  max,
  paso = 1,
  unidad,
  onCambio,
}: {
  etiqueta: string;
  valor: number | undefined;
  heredado?: { valor: number; de: string };
  min: number;
  max: number;
  paso?: number;
  /** «px» o «grados»: se dice detrás del valor. */
  unidad: string;
  onCambio: (v: number | undefined) => void;
}) => {
  const id = useId();
  const estado = `${id}-estado`;
  const { soloLectura } = useContext(EditorSkinContexto);
  const quitar = heredado ? 'Usar el heredado' : 'Restablecer';
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <label htmlFor={id} className="text-sm text-on-surface min-w-0 flex-1">
        {etiqueta} <span className="text-on-surface-muted">({unidad})</span>
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={paso}
        value={valor ?? ''}
        placeholder={heredado ? String(heredado.valor) : ''}
        disabled={soloLectura}
        aria-describedby={estado}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          onCambio(Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined);
        }}
        className={`${CLASE_CONTROL} w-24`}
      />
      <span id={estado} className="text-xs text-on-surface-muted">
        {valor !== undefined ? `De ${min} a ${max}` : heredado ? `${heredado.valor}, de ${heredado.de}` : 'Como siempre'}
      </span>
      {valor !== undefined && !soloLectura && (
        <button type="button" className={CLASE_BOTON_PEQUENO} onClick={() => onCambio(undefined)} aria-label={`${quitar}: ${etiqueta.toLowerCase()}`}>
          {quitar}
        </button>
      )}
    </div>
  );
};
