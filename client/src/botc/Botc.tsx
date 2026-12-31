import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Entrada from './Entrada';
import SalaJuego from './SalaJuego';
import Cabecera from './Cabecera';
import ListaSalas from './ListaSalas';
import { clearInvitado, getInvitado, setInvitado } from './invitado';
import { RUTA_SALAS, listarSalas, salaDeLaRuta } from './salas';
import VersionWeb from './VersionWeb';
import { botonPrincipal } from './estilos';

/** La sala del enlace: no cambia mientras la página está abierta (de una sala a otra se va con un enlace). */
const SALA = salaDeLaRuta();

/** El enlace ya no lleva a ninguna sala (no existe, o se cerró por llevar mucho vacía): se dice y se ofrece la lista. */
const SalaNoExiste = ({ sala }: { sala: string }) => {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => tituloRef.current?.focus(), []);
  return (
    <>
      <h1 ref={tituloRef} tabIndex={-1} className="mb-2 font-display text-4xl text-gold-bright drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] focus:outline-none">
        Esa sala no existe
      </h1>
      <p className="mb-8 text-lg text-on-surface [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
        No hay ninguna sala llamada «{sala}»: puede que se haya cerrado por llevar un rato vacía.
      </p>
      <a href={RUTA_SALAS} className={botonPrincipal}>
        Ver las salas abiertas
      </a>
    </>
  );
};

/**
 * Clocktower online. Es una página aparte (play.html, con su propio bundle y su
 * propio CSS) que se abre siempre en otra ventana desde Rituales y rompe con
 * el resto de la web: cabecera mínima y sin navegación.
 *
 * Sin sala en el enlace (/botc), la lista de salas abiertas y crear una. Con ella
 * (/play/nombre), esa sala: se entra con la sesión de la web o, sin ella, como
 * invitado con un nombre; en los dos casos, como visitante.
 *
 * La prioridad es que se pueda jugar con lector de pantalla, así que todo lo
 * decorativo va oculto (alt vacío, aria-hidden) para que no se lea de más.
 */
const Botc = () => {
  const { user, token, isAuthenticated, logout, sessionExpired, dismissSessionExpired } = useAuth();
  const [invitado, setInvitadoState] = useState<string | null>(getInvitado);
  // Solo se mueve el foco al cambiar de pantalla, no al cargar la página.
  const [cambio, setCambio] = useState(false);
  // Error con el que se vuelve a la entrada (nombre de invitado ya en uso).
  const [errorInvitado, setErrorInvitado] = useState('');
  // En la lista de salas, sin sesión: ha pedido iniciarla para crear una sala.
  const [iniciando, setIniciando] = useState(false);
  // El servidor dice que la sala del enlace no existe.
  const [noExiste, setNoExiste] = useState(false);

  const nombre = isAuthenticated ? user!.username : invitado;
  const dentro = !!SALA && !!nombre && !noExiste;
  const pidiendoSesion = iniciando && !isAuthenticated;

  // Al cambiar de pantalla (entrar, salir, ir a iniciar sesión o volver), el foco va al nuevo título.
  const pantalla = `${dentro}:${pidiendoSesion}`;
  const [antes, setAntes] = useState(pantalla);
  if (antes !== pantalla) {
    setAntes(pantalla);
    setCambio(true);
  }

  // El título de la página dice en qué sala se está (o que es la lista).
  useEffect(() => {
    document.title = `${SALA ?? 'Salas'} · Clocktower online · La Secta`;
  }, []);

  // Antes de pedir con qué nombre entrar, se mira si la sala del enlace existe (si
  // no se puede saber, se sigue: al entrar lo dirá el servidor).
  useEffect(() => {
    if (!SALA) return;
    let vivo = true;
    void listarSalas()
      .then((salas) => vivo && !salas.some((s) => s.nombre === SALA) && setNoExiste(true))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  const entrarComoInvitado = (n: string) => {
    setErrorInvitado('');
    setInvitado(n);
    setInvitadoState(n);
    dismissSessionExpired();
  };

  const nombreOcupado = (n: string) => {
    clearInvitado();
    setInvitadoState(null);
    setErrorInvitado(`Ya hay alguien llamado ${n} en la sala. Elige otro nombre.`);
  };

  const salir = () => {
    if (isAuthenticated) logout();
    else {
      clearInvitado();
      setInvitadoState(null);
    }
  };

  if (dentro) {
    return (
      // Sin fondo propio: se ve el de la sala (el del body, ver botc.css)
      <div className="min-h-screen flex flex-col text-on-surface">
        <SalaJuego
          sala={SALA}
          cuenta={
            isAuthenticated && token
              ? { token, id: user!.id, username: user!.username, avatar: user!.profilePicture || null }
              : null
          }
          invitado={invitado}
          enfocar={cambio}
          onSalir={salir}
          onNombreOcupado={nombreOcupado}
          onNoExiste={() => setNoExiste(true)}
        />
      </div>
    );
  }

  const aviso = sessionExpired ? 'Tu sesión ha caducado. Vuelve a entrar.' : '';
  return (
    <div className="min-h-screen flex flex-col text-on-surface">
      <Cabecera />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8">
        {SALA && noExiste && <SalaNoExiste sala={SALA} />}
        {SALA && !noExiste && <Entrada enfocar={cambio} aviso={aviso} errorInvitado={errorInvitado} onInvitado={entrarComoInvitado} />}
        {!SALA && pidiendoSesion && (
          <Entrada enfocar={cambio} aviso={aviso} errorInvitado="" onInvitado={entrarComoInvitado} alVolver={() => setIniciando(false)} />
        )}
        {!SALA && !pidiendoSesion && (
          <ListaSalas enfocar={cambio} token={isAuthenticated ? token : null} onIniciarSesion={() => setIniciando(true)} />
        )}
      </main>
      {/* La versión de la web, abajo a la derecha: abre el historial de cambios */}
      <VersionWeb className="fixed bottom-1 right-3" />
    </div>
  );
};

export default Botc;
