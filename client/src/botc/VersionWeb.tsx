import { useState } from 'react';
import ChangelogModal from '../components/ChangelogModal';
import changelog from '../data/changelog.json';

/** La versión de la web: la primera del historial de cambios. */
const VERSION = changelog[0]?.version ?? '0.1.0';

/**
 * La versión de la web, en pequeño (abajo a la derecha): al pulsarla se abre el
 * historial de cambios, el mismo de la web (ChangelogModal: un diálogo que se lleva
 * el foco y, al cerrarse, lo devuelve aquí). Dónde va lo dice quien la usa (`className`).
 */
const VersionWeb = ({ className = '' }: { className?: string }) => {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-haspopup="dialog"
        aria-label={`Versión ${VERSION}, ver los cambios`}
        className={`rounded px-2 py-1 font-ui text-[0.7rem] font-semibold tracking-wider text-on-surface-muted [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] hover:text-gold-bright focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main ${className}`}
      >
        v{VERSION}
      </button>
      <ChangelogModal isOpen={abierto} onClose={() => setAbierto(false)} />
    </>
  );
};

export default VersionWeb;
