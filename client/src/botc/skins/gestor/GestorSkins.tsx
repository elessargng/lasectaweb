import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Skin } from '../tipos';
import { borrarSkin, listarSkins } from './api';
import { CLASE_BOTON_PEQUENO } from './campos';
import EditorSkin from './EditorSkin';

/** «12-24» → «24/12». */
const dia = (md: string) => `${md.slice(3)}/${md.slice(0, 2)}`;

/**
 * Las skins de la sala de juego (solo administración): la lista, con crear, editar y
 * borrar, y el editor con su vista previa. Al abrir el editor, el foco va a su título;
 * al cerrarlo, vuelve al botón que lo abrió. Lo que pasa se avisa en un aviso educado.
 */
const GestorSkins = ({ token }: { token: string }) => {
  const [skins, setSkins] = useState<Skin[] | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  /** La que se edita: una skin, «nueva» o ninguna (la lista). */
  const [editando, setEditando] = useState<Skin | 'nueva' | null>(null);
  /** A qué botón vuelve el foco al cerrar el editor (el id de la skin, o «nueva»). */
  const volverA = useRef<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  const cargar = useCallback(async () => {
    try {
      setSkins(await listarSkins(token));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las skins.');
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

  // De vuelta a la lista: el foco, al botón que abrió el editor
  useEffect(() => {
    if (editando !== null || !volverA.current) return;
    const destino = document.querySelector<HTMLElement>(`[data-volver="${volverA.current}"]`);
    // Una recién creada aún no está en la lista: mientras llega, el foco espera en el título
    if (destino) {
      destino.focus();
      volverA.current = null;
    } else titulo.current?.focus();
  }, [editando, skins]);

  const abrir = (s: Skin | 'nueva') => {
    setAviso('');
    volverA.current = s === 'nueva' ? 'nueva' : String(s.id);
    setEditando(s);
  };

  const borrar = async (s: Skin) => {
    if (!window.confirm(`¿Borrar la skin «${s.nombre}»? Se borran también los archivos que solo usaba ella. No se puede deshacer.`)) return;
    try {
      await borrarSkin(token, s.id);
      setAviso(`Skin «${s.nombre}» borrada.`);
      await cargar();
      titulo.current?.focus();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo borrar la skin.');
    }
  };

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

      {editando !== null ? (
        <EditorSkin
          key={editando === 'nueva' ? 'nueva' : editando.id}
          skin={editando === 'nueva' ? null : editando}
          token={token}
          onCerrar={() => setEditando(null)}
          onGuardada={(s, nueva) => {
            setAviso(nueva ? `Skin «${s.nombre}» creada.` : `Skin «${s.nombre}» guardada.`);
            volverA.current = String(s.id);
            setEditando(null);
            void cargar();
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
          {skins.length === 0 ? (
            <p className="text-on-surface-muted italic">Aún no hay skins.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-outline-ghost/40 border border-outline-ghost rounded bg-surface-low">
              {skins.map((s) => (
                <li key={s.id} className="flex items-center gap-4 flex-wrap p-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-on-surface font-medium">{s.nombre}</p>
                    <p className="text-xs text-on-surface-muted">
                      {s.publicada ? 'Publicada' : 'Sin publicar'}
                      {s.definicion.temporada && ` · de temporada, del ${dia(s.definicion.temporada.desde)} al ${dia(s.definicion.temporada.hasta)}`}
                    </p>
                  </div>
                  <button type="button" data-volver={s.id} className={CLASE_BOTON_PEQUENO} onClick={() => abrir(s)} aria-label={`Editar ${s.nombre}`}>
                    Editar
                  </button>
                  <button type="button" className={CLASE_BOTON_PEQUENO} onClick={() => void borrar(s)} aria-label={`Borrar ${s.nombre}`}>
                    Borrar
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" data-volver="nueva" className={`${CLASE_BOTON_PEQUENO} self-start`} onClick={() => abrir('nueva')}>
            Nueva skin
          </button>
        </>
      )}
    </section>
  );
};

export default GestorSkins;
