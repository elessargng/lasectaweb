import { useEffect, useRef, useState, type FormEvent } from 'react';
import Dialog from '../components/Dialog';
import { botonPrincipal, botonSecundario, campo } from './estilos';
import { NOMBRE_SALA, crearSala, motivoNombreInvalido, rutaDeSala } from './salas';

interface DialogoCrearSalaProps {
  /** La sesión de quien la crea. */
  token: string;
  onCerrar: () => void;
}

/**
 * Crear una sala: se pide su nombre, que es el final de su enlace (por eso solo
 * minúsculas, números y guiones). Al abrirse, el foco va al diálogo (se lee su
 * título); si el nombre no vale, el foco va al campo y el error se lee con él.
 * Creada, se entra en ella.
 */
const DialogoCrearSala = ({ token, onCerrar }: DialogoCrearSalaProps) => {
  const [nombre, setNombre] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const campoRef = useRef<HTMLInputElement>(null);

  // El foco va al campo cuando el error ya está pintado, para que el lector lo lea con él.
  useEffect(() => {
    if (error) campoRef.current?.focus();
  }, [error]);

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const motivo = motivoNombreInvalido(nombre);
    if (motivo) return setError(motivo);
    setEnviando(true);
    try {
      const sala = await crearSala(nombre, token);
      window.location.assign(rutaDeSala(sala.nombre));
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : '';
      setError(mensaje && mensaje !== 'Failed to fetch' ? mensaje : 'No se pudo conectar con el servidor. Inténtalo de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sala-velo">
      <Dialog onClose={onCerrar} labelledBy="crear-sala-titulo" className="w-full max-w-md sala-cofre sala-cofre-esquinas p-6">
        <h2 id="crear-sala-titulo" className="mb-4 sala-cofre-titulo">
          Crear sala
        </h2>
        <form onSubmit={crear} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="crear-sala-nombre" className="campo-etiqueta mb-0!">
              Nombre de la sala
            </label>
            <input
              id="crear-sala-nombre"
              ref={campoRef}
              required
              maxLength={NOMBRE_SALA.max}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                if (error) setError('');
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'crear-sala-error crear-sala-ayuda' : 'crear-sala-ayuda'}
              className={campo}
            />
            {error && (
              <p id="crear-sala-error" className="text-sm text-blood-pale">
                {error}
              </p>
            )}
            <p id="crear-sala-ayuda" className="text-xs text-on-surface-muted">
              Minúsculas, números y guiones, sin espacios. Será su enlace: lasecta.es/botc/{nombre || 'nombre'}
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onCerrar} className={botonSecundario}>
              Cancelar
            </button>
            <button type="submit" aria-disabled={enviando} className={botonPrincipal}>
              {enviando ? 'Creando…' : 'Crear sala'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};

export default DialogoCrearSala;
