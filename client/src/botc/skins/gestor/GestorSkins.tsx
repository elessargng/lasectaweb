import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { SKIN_DE_SERIE } from '../herencia';
import type { SkinGestion } from '../tipos';
import { borrarSkin, clonarSkin, listarSkins, versionarSkin } from './api';
import { CLASE_BOTON_PEQUENO, CLASE_CONTROL } from './campos';
import EditorSkin from './EditorSkin';

/** «12-24» → «24/12». */
const dia = (md: string) => `${md.slice(3)}/${md.slice(0, 2)}`;

type Modo = 'clonar' | 'versionar';

/** Una nueva a partir de otra: el formulario del nombre, en la lista. */
interface NuevaDesde {
  modo: Modo;
  origen: SkinGestion;
}

/**
 * Las skins de la sala de juego (solo administración): la lista, con editar (o ver, las
 * que vienen con el código), clonar, versionar y borrar, y el editor con su vista previa.
 * Al abrir el editor, el foco va a su título; al cerrarlo, vuelve al botón que lo abrió.
 * Lo que pasa se avisa en un aviso educado.
 */
const GestorSkins = ({ token }: { token: string }) => {
  const id = useId();
  const [skins, setSkins] = useState<SkinGestion[] | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  /** El id de la que se edita (o se ve), o ninguna (la lista). */
  const [editando, setEditando] = useState<string | null>(null);
  const [nueva, setNueva] = useState<NuevaDesde | null>(null);
  const [nombreNueva, setNombreNueva] = useState('');
  const [creando, setCreando] = useState(false);
  /** A qué botón vuelve el foco al cerrar el editor o el formulario (su data-volver). */
  const volverA = useRef<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const campoNombre = useRef<HTMLInputElement>(null);

  const cargar = useCallback(async () => {
    try {
      const lista = await listarSkins(token);
      setSkins(lista);
      setError('');
      return lista;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las skins.');
      return null;
    }
  }, [token]);

  useEffect(() => {
    let vivo = true;
    listarSkins(token)
      .then((s) => vivo && setSkins(s))
      .catch((e) => vivo && setError(e instanceof Error ? e.message : 'No se pudieron cargar las skins.'));
    return () => {
      vivo = false;
    };
  }, [token]);

  // De vuelta a la lista: el foco, al botón que abrió el editor o el formulario
  useEffect(() => {
    if (editando !== null || nueva !== null || !volverA.current) return;
    const destino = document.querySelector<HTMLElement>(`[data-volver="${volverA.current}"]`);
    if (destino) {
      destino.focus();
      volverA.current = null;
    } else titulo.current?.focus();
  }, [editando, nueva, skins]);

  // Al abrir el formulario de la nueva, el foco a su nombre
  useEffect(() => {
    if (nueva) campoNombre.current?.focus();
  }, [nueva]);

  const nombreDe = (idSkin: string | null) => skins?.find((s) => s.id === idSkin)?.nombre ?? idSkin ?? '';

  const abrir = (s: SkinGestion) => {
    setAviso('');
    volverA.current = `editar-${s.id}`;
    setEditando(s.id);
  };

  const pedirNueva = (modo: Modo, origen: SkinGestion, desde: string) => {
    setAviso('');
    setError('');
    volverA.current = desde;
    setNombreNueva(origen.id === SKIN_DE_SERIE ? '' : modo === 'clonar' ? `${origen.nombre} (copia)` : `${origen.nombre} (versión)`);
    setNueva({ modo, origen });
  };

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    if (!nueva || creando) return;
    const nombre = nombreNueva.trim();
    if (!nombre) {
      setError('Ponle un nombre.');
      campoNombre.current?.focus();
      return;
    }
    setCreando(true);
    try {
      const hacer = nueva.modo === 'clonar' ? clonarSkin : versionarSkin;
      const creada = await hacer(token, nueva.origen.id, nombre);
      setError('');
      setAviso(`Skin «${creada.nombre}» creada${nueva.modo === 'clonar' ? `, copia de «${nueva.origen.nombre}»` : `: hereda de «${nueva.origen.nombre}»`}.`);
      await cargar();
      volverA.current = `editar-${creada.id}`;
      setNueva(null);
      setEditando(creada.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la skin.');
    } finally {
      setCreando(false);
    }
  };

  const borrar = async (s: SkinGestion) => {
    if (!window.confirm(`¿Borrar la skin «${s.nombre}» con todos sus archivos? No se puede deshacer.`)) return;
    try {
      await borrarSkin(token, s.id);
      setAviso(`Skin «${s.nombre}» borrada.`);
      await cargar();
      titulo.current?.focus();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo borrar la skin.');
    }
  };

  const enEdicion = editando !== null ? skins?.find((s) => s.id === editando) : undefined;
  const deSerie = skins?.find((s) => s.id === SKIN_DE_SERIE);

  return (
    <section aria-labelledby="gestion-skins" className="mt-12 flex flex-col gap-6">
      <h2 id="gestion-skins" ref={titulo} tabIndex={-1} className="text-2xl font-display font-medium text-white border-b border-outline-ghost pb-4 focus:outline-none">
        Skins de la sala de juego
      </h2>

      <p role="status" className="text-sm text-on-surface empty:hidden">
        {aviso}
      </p>
      {error && (
        <p role="alert" className="bg-blood/10 border border-blood/50 text-blood-bright p-4 rounded text-sm">
          {error}
        </p>
      )}

      {enEdicion && skins ? (
        <EditorSkin
          key={enEdicion.id}
          skin={enEdicion}
          todas={skins}
          token={token}
          onCerrar={() => setEditando(null)}
          onGuardada={(s) => {
            setAviso(`Skin «${s.nombre}» guardada.`);
            volverA.current = `editar-${s.id}`;
            setEditando(null);
            void cargar();
          }}
          onNuevaDesde={(modo) => {
            setEditando(null);
            pedirNueva(modo, enEdicion, `editar-${enEdicion.id}`);
          }}
        />
      ) : skins === null ? (
        !error && (
          <p className="flex items-center gap-2 text-on-surface-muted">
            <Loader2 className="animate-spin motion-reduce:animate-none" size={18} /> Cargando las skins…
          </p>
        )
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-outline-ghost/40 border border-outline-ghost rounded bg-surface-low">
            {skins.map((s) => {
              const temporada = s.propia.temporada;
              return (
                <li key={s.id} className="flex items-center gap-4 flex-wrap p-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-on-surface font-medium">{s.nombre}</p>
                    <p className="text-xs text-on-surface-muted">
                      {s.id === SKIN_DE_SERIE
                        ? 'La de serie: de ella heredan todas'
                        : [
                            s.publicada ? 'Publicada' : 'Sin publicar',
                            s.editable ? null : 'viene con el código',
                            s.hereda && s.hereda !== SKIN_DE_SERIE ? `hereda de «${nombreDe(s.hereda)}»` : null,
                            temporada ? `de temporada, del ${dia(temporada.desde)} al ${dia(temporada.hasta)}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                      {s.error && <span className="text-blood-bright"> · No sale en la sala: {s.error}</span>}
                    </p>
                  </div>
                  <button type="button" data-volver={`editar-${s.id}`} className={CLASE_BOTON_PEQUENO} onClick={() => abrir(s)} aria-label={`${s.editable ? 'Editar' : 'Ver'} ${s.nombre}`}>
                    {s.editable ? 'Editar' : 'Ver'}
                  </button>
                  {s.id !== SKIN_DE_SERIE && (
                    <button
                      type="button"
                      data-volver={`clonar-${s.id}`}
                      className={CLASE_BOTON_PEQUENO}
                      onClick={() => pedirNueva('clonar', s, `clonar-${s.id}`)}
                      aria-label={`Clonar ${s.nombre}`}
                    >
                      Clonar
                    </button>
                  )}
                  {s.id !== SKIN_DE_SERIE && (
                    <button
                      type="button"
                      data-volver={`versionar-${s.id}`}
                      className={CLASE_BOTON_PEQUENO}
                      onClick={() => pedirNueva('versionar', s, `versionar-${s.id}`)}
                      aria-label={`Versionar ${s.nombre}`}
                    >
                      Versionar
                    </button>
                  )}
                  {s.editable &&
                    (s.hijas.length ? (
                      <p className="text-xs text-on-surface-muted basis-full">
                        No se puede borrar: heredan de ella {s.hijas.map((h) => `«${nombreDe(h)}»`).join(', ')}.
                      </p>
                    ) : (
                      <button type="button" className={CLASE_BOTON_PEQUENO} onClick={() => void borrar(s)} aria-label={`Borrar ${s.nombre}`}>
                        Borrar
                      </button>
                    ))}
                </li>
              );
            })}
          </ul>

          {nueva ? (
            <form onSubmit={(e) => void crear(e)} aria-labelledby={`${id}-nueva`} className="flex flex-col gap-3 border border-outline-ghost rounded p-4 bg-surface-low" noValidate>
              <h3 id={`${id}-nueva`} className="text-lg font-ui text-on-surface">
                {nueva.origen.id === SKIN_DE_SERIE
                  ? 'Nueva skin'
                  : nueva.modo === 'clonar'
                    ? `Clonar «${nueva.origen.nombre}»`
                    : `Versionar «${nueva.origen.nombre}»`}
              </h3>
              <p id={`${id}-nueva-ayuda`} className="text-sm text-on-surface-muted">
                {nueva.origen.id === SKIN_DE_SERIE
                  ? 'Empieza como la de serie y solo guarda lo que cambies.'
                  : nueva.modo === 'clonar'
                    ? 'Una copia entera, con sus archivos: lo que cambie la original ya no le llega.'
                    : 'Hereda todo de la original y solo guarda lo que cambies: lo que cambie la original le llega.'}{' '}
                Sale sin publicar.
              </p>
              <label htmlFor={`${id}-nombre`} className="text-sm text-on-surface">
                Nombre
              </label>
              <input
                id={`${id}-nombre`}
                ref={campoNombre}
                className={CLASE_CONTROL}
                value={nombreNueva}
                maxLength={60}
                onChange={(e) => setNombreNueva(e.target.value)}
                aria-describedby={`${id}-nueva-ayuda`}
                required
              />
              <div className="flex gap-3 flex-wrap">
                <button type="submit" className={CLASE_BOTON_PEQUENO} disabled={creando}>
                  {creando ? 'Creando…' : 'Crear'}
                </button>
                <button type="button" className={CLASE_BOTON_PEQUENO} onClick={() => setNueva(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            deSerie && (
              <button type="button" data-volver="nueva" className={`${CLASE_BOTON_PEQUENO} self-start`} onClick={() => pedirNueva('versionar', deSerie, 'nueva')}>
                Nueva skin
              </button>
            )
          )}
        </>
      )}
    </section>
  );
};

export default GestorSkins;
