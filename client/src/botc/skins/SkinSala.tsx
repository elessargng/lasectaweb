import { useState } from 'react';
import { useAriaLive } from '../avisosConfig';
import { campo } from '../estilos';
import type { ResultadoAccion } from '../useSala';
import type { CatalogoSkins } from './tipos';

interface SkinSalaProps {
  /** La que hay puesta (su id), o null: ninguna. */
  skin: number | null;
  /** Las publicadas. */
  catalogo: CatalogoSkins['skins'];
  /** La de temporada que toca hoy, si hay (se ve si no se pone ninguna). */
  temporada: string | null;
  onCambiar: (skin: number | null) => Promise<ResultadoAccion>;
}

/**
 * En la pestaña Partida (narradores): la skin de la sala. La que se pone la ven
 * todos y manda sobre la de temporada y sobre lo que cada uno haya elegido. El
 * resultado se dice al momento.
 */
const SkinSala = ({ skin, catalogo, temporada, onCambiar }: SkinSalaProps) => {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const ariaLive = useAriaLive('errores');

  const cambiar = async (valor: string) => {
    setEnviando(true);
    setError('');
    const r = await onCambiar(valor ? Number(valor) : null);
    setEnviando(false);
    if (!r.ok) setError(r.error);
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="sala-pref-skin" className="text-sm">
        Skin de la sala
      </label>
      <select
        id="sala-pref-skin"
        value={skin ?? ''}
        disabled={enviando}
        onChange={(e) => void cambiar(e.target.value)}
        aria-describedby={error ? 'sala-pref-skin-ayuda sala-pref-skin-error' : 'sala-pref-skin-ayuda'}
        aria-invalid={!!error || undefined}
        className={`${campo} max-w-xs`}
      >
        <option value="">Ninguna</option>
        {catalogo.map((s) => (
          <option key={s.id} value={s.id}>
            {s.nombre}
          </option>
        ))}
      </select>
      <p id="sala-pref-skin-ayuda" className="text-xs text-on-surface-muted">
        La ven todos: colores, fondo, efectos, fichas y marcos. Con «Ninguna», cada uno ve
        {temporada ? ` la de temporada (${temporada}) o la de siempre, como prefiera.` : ' la sala como siempre.'}
      </p>
      <p id="sala-pref-skin-error" aria-live={ariaLive} className="text-xs text-blood-pale">
        {error}
      </p>
    </div>
  );
};

export default SkinSala;
