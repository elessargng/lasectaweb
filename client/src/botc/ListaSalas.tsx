import { useEffect, useRef, useState } from 'react';
import DialogoCrearSala from './DialogoCrearSala';
import { botonPrincipal } from './estilos';
import { listarSalas, rutaDeSala, textoDeFase, type SalaResumen } from './salas';

/** Cada cuánto se vuelve a pedir la lista (jugadores, fase y guion cambian solos). */
const REFRESCO_MS = 15000;

interface ListaSalasProps {
  /** Hay que mover el foco al título (se vuelve aquí desde otra pantalla). */
  enfocar: boolean;
  /** La sesión de la web, si la hay: hace falta para crear una sala. */
  token: string | null;
  /** Sin sesión, se pide iniciarla para crear una sala. */
  onIniciarSesion: () => void;
}

/** Lo que se dice de una sala junto a su enlace: cuántos juegan, por dónde va la partida y con qué guion. */
const detalle = (sala: SalaResumen) =>
  `${sala.jugadores} de ${sala.asientos} jugadores. ${textoDeFase(sala.fase)}. ${sala.guion ? `Guion: ${sala.guion}.` : 'Sin guion.'}`;

/**
 * La lista de salas abiertas, para elegir en cuál entrar, y el botón de crear una
 * (con sesión). Cada sala es un título con su enlace (se llega a cada una por
 * títulos o con el tabulador) y, como descripción del enlace, sus jugadores, su
 * fase y su guion. La lista se pone al día sola, sin avisar al lector: no es
 * urgente y lo leería cada pocos segundos.
 */
const ListaSalas = ({ enfocar, token, onIniciarSesion }: ListaSalasProps) => {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const [salas, setSalas] = useState<SalaResumen[] | null>(null);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    if (enfocar) tituloRef.current?.focus();
  }, [enfocar]);

  useEffect(() => {
    let vivo = true;
    const cargar = () =>
      listarSalas()
        .then((lista) => vivo && (setSalas(lista), setError('')))
        .catch(() => vivo && setError('No se han podido cargar las salas. Se volverá a intentar en unos segundos.'));
    const alVolver = () => document.visibilityState === 'visible' && void cargar();
    void cargar();
    const reloj = window.setInterval(alVolver, REFRESCO_MS);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      vivo = false;
      window.clearInterval(reloj);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, []);

  return (
    <>
      <h1 ref={tituloRef} tabIndex={-1} className="mb-2 font-display text-4xl text-gold-bright drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] focus:outline-none">
        Salas de juego
      </h1>
      <p className="mb-6 text-lg text-on-surface [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
        Entra en una sala abierta o crea una nueva.
      </p>

      <div className="mb-8">
        {token ? (
          <button type="button" onClick={() => setCreando(true)} className={botonPrincipal}>
            Crear sala
          </button>
        ) : (
          <button type="button" onClick={onIniciarSesion} className={botonPrincipal}>
            Iniciar sesión para crear una sala
          </button>
        )}
      </div>

      <div aria-live="polite">{error && <p className="sala-aviso sala-aviso-error mb-6 px-4 py-3">{error}</p>}</div>

      {salas === null && !error && <p className="text-on-surface-muted">Cargando las salas…</p>}
      {salas?.length === 0 && <p className="sala-aviso px-4 py-3">No hay ninguna sala abierta.</p>}
      {!!salas?.length && (
        <ul className="grid gap-4 md:grid-cols-2">
          {salas.map((sala) => (
            <li key={sala.nombre} className="sala-cofre sala-cofre-esquinas p-5">
              <h2 className="sala-cofre-titulo mb-2">
                <a
                  href={rutaDeSala(sala.nombre)}
                  aria-describedby={`sala-detalle-${sala.nombre}`}
                  className="text-theme-main underline decoration-theme-main/40 underline-offset-4 hover:text-gold-bright"
                >
                  {sala.nombre}
                </a>
              </h2>
              <p id={`sala-detalle-${sala.nombre}`} className="text-sm text-on-surface-muted">
                {detalle(sala)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {creando && token && <DialogoCrearSala token={token} onCerrar={() => setCreando(false)} />}
    </>
  );
};

export default ListaSalas;
