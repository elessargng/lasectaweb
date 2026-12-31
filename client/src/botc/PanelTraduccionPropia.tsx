import { useState, type ChangeEvent } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { BASES_TRADUCCION, BASE_DEFECTO, IDIOMA_DEFECTO, TRADUCCION_PROPIA } from '../utils/idiomasPersonajes';
import { botonSecundario, campo } from './estilos';
import type { PreferenciasSala } from './preferencias';
import { MAX_ARCHIVO, guardarTraduccionPropia, leerTraduccionPropia, plantillaDe, useTraduccionPropia } from './traduccionPropia';

interface PanelTraduccionPropiaProps {
  preferencias: PreferenciasSala;
  onCambiar: (cambios: Partial<PreferenciasSala>) => void;
}

interface Aviso {
  texto: string;
  error: boolean;
}

/** Guarda un JSON como archivo, desde el navegador. */
function descargar(nombre: string, datos: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
  const enlace = Object.assign(document.createElement('a'), { href: url, download: nombre });
  enlace.click();
  URL.revokeObjectURL(url);
}

/** Si el archivo dice él mismo sobre qué base va. */
const traeBase = (datos: unknown) => !!datos && typeof datos === 'object' && !Array.isArray(datos) && 'base' in datos;

/**
 * En la pestaña Usuario, bajo los idiomas: subir un JSON con nombres y descripciones
 * propios de los personajes (ver traduccionPropia). Solo lo ve quien lo sube y se guarda en este
 * navegador; lo que no traiga se ve en la base elegida. Al subirlo queda elegido
 * para los nombres y las descripciones; al quitarlo, se vuelve al idioma de entrada.
 */
const PanelTraduccionPropia = ({ preferencias, onCambiar }: PanelTraduccionPropiaProps) => {
  const propia = useTraduccionPropia();
  const [baseElegida, setBaseElegida] = useState(BASE_DEFECTO);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const base = propia?.base ?? baseElegida;

  const subir = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = ''; // para poder volver a subir el mismo
    if (!archivo) return;
    try {
      if (archivo.size > MAX_ARCHIVO) throw new Error('El archivo pasa de 1 MB.');
      const datos: unknown = JSON.parse(await archivo.text());
      const leida = leerTraduccionPropia(datos, archivo.name.replace(/\.json$/i, ''));
      const nueva = traeBase(datos) ? leida : { ...leida, base };
      guardarTraduccionPropia(nueva);
      onCambiar({ idiomaNombres: TRADUCCION_PROPIA, idiomaDescripciones: TRADUCCION_PROPIA });
      setAviso({ texto: `Cargada «${nueva.nombre}», con ${nueva.personajes.length} personajes. Ya se ve en nombres y descripciones.`, error: false });
    } catch (error) {
      const texto = error instanceof SyntaxError ? 'El archivo no es un JSON válido.' : (error as Error).message;
      setAviso({ texto, error: true });
    }
  };

  const cambiarBase = (id: string) => {
    setBaseElegida(id);
    if (propia) guardarTraduccionPropia({ ...propia, base: id });
  };

  const quitar = () => {
    guardarTraduccionPropia(null);
    const cambios: Partial<PreferenciasSala> = {};
    if (preferencias.idiomaNombres === TRADUCCION_PROPIA) cambios.idiomaNombres = IDIOMA_DEFECTO;
    if (preferencias.idiomaDescripciones === TRADUCCION_PROPIA) cambios.idiomaDescripciones = IDIOMA_DEFECTO;
    onCambiar(cambios);
    setAviso({ texto: 'Traducción propia quitada.', error: false });
  };

  const plantilla = () =>
    plantillaDe(base)
      .then((datos) => descargar(`traduccion-${base}.json`, datos))
      .catch(() => setAviso({ texto: 'No se ha podido preparar la plantilla. Inténtalo de nuevo.', error: true }));

  return (
    <fieldset aria-describedby="sala-pref-traduccion-ayuda" className="flex flex-col gap-4 border-t border-outline-ghost pt-6">
      <legend className="float-left mb-2 w-full text-sm text-on-surface-muted">Traducción propia</legend>
      <p id="sala-pref-traduccion-ayuda" className="text-xs text-on-surface-muted">
        Sube un archivo JSON con tus nombres y descripciones de los personajes. Solo los ves tú y se guardan en este navegador. Lo que
        el archivo no traiga, y los recordatorios, se ven en la base.
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor="sala-pref-traduccion-base" className="text-sm">
          Base
        </label>
        <select id="sala-pref-traduccion-base" value={base} onChange={(e) => cambiarBase(e.target.value)} className={campo}>
          {BASES_TRADUCCION.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nombre}
            </option>
          ))}
        </select>
      </div>
      {propia && (
        <p className="text-sm">
          Cargada: «<span lang={propia.codigo}>{propia.nombre}</span>», con {propia.personajes.length} personajes.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={`${botonSecundario} cursor-pointer focus-within:ring-2 focus-within:ring-theme-main`}>
          <Upload className="h-4 w-4" />
          {propia ? 'Subir otra' : 'Subir traducción'}
          <input type="file" accept="application/json,.json" onChange={(e) => void subir(e)} className="sr-only" />
        </label>
        <button type="button" onClick={() => void plantilla()} className={botonSecundario}>
          <Download className="h-4 w-4" />
          Descargar plantilla
        </button>
        {propia && (
          <button type="button" onClick={quitar} className={botonSecundario}>
            <Trash2 className="h-4 w-4" />
            Quitar
          </button>
        )}
      </div>
      <p aria-live="polite" className={`min-h-4 text-xs ${aviso?.error ? 'text-blood-bright' : 'text-on-surface-muted'}`}>
        {aviso?.texto}
      </p>
    </fieldset>
  );
};

export default PanelTraduccionPropia;
