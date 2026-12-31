import { useRef } from 'react';
import { botonPrincipal, botonSecundario } from './estilos';
import { idNombreNarrador } from './ids';
import type { Participante, ResultadoAccion } from './useSala';

interface PeticionesAlNarradorProps {
  /** Id del título (único en la página). */
  id: string;
  titulo: string;
  /** Quiénes lo piden. Si nadie, no sale. */
  piden: Participante[];
  /** Lo que pide cada uno, detrás de su nombre: «pide ver el grimorio.» */
  frase: string;
  /** El narrador que responde (su nombre recibe el foco al quedarse la lista vacía). */
  yo: Participante;
  responder: (participanteId: string, aceptar: boolean) => Promise<ResultadoAccion>;
  onError: (mensaje: string) => void;
}

/**
 * Debajo de los narradores, para ellos: quién les pide algo (ver el grimorio, ser
 * narrador), con Aceptar y Rechazar. Si no lo pide nadie, no sale.
 */
const PeticionesAlNarrador = ({ id, titulo, piden, frase, yo, responder, onError }: PeticionesAlNarradorProps) => {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  if (piden.length === 0) return null;

  // La fila respondida desaparece: el foco va al título (o, si ya no queda nada, al propio nombre).
  const contestar = async (p: Participante, aceptar: boolean) => {
    const r = await responder(p.id, aceptar);
    if (!r.ok) return onError(r.error);
    window.setTimeout(() => {
      (tituloRef.current ?? document.getElementById(idNombreNarrador(yo.id)))?.focus();
    }, 0);
  };

  return (
    <section aria-labelledby={id} className="max-w-xs rounded border border-theme-main/60 bg-surface p-3 text-sm">
      <h2 id={id} ref={tituloRef} tabIndex={-1} className="mb-2 font-semibold text-theme-main focus:outline-none">
        {titulo}
      </h2>
      <ul className="flex flex-col gap-3">
        {piden.map((p) => (
          <li key={p.id} className="flex flex-col gap-1">
            <p>
              <span className="font-semibold">{p.nombre}</span> {frase}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => void contestar(p, true)} aria-label={`Aceptar a ${p.nombre}`} className={`${botonPrincipal} px-2 py-1 text-xs`}>
                Aceptar
              </button>
              <button type="button" onClick={() => void contestar(p, false)} aria-label={`Rechazar a ${p.nombre}`} className={`${botonSecundario} px-2 py-1 text-xs`}>
                Rechazar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PeticionesAlNarrador;
