import PanelTraduccionPropia from './PanelTraduccionPropia';
import SelectorIdioma from './SelectorIdioma';
import type { PreferenciasSala } from './preferencias';
import { campo } from './estilos';

interface PanelIdiomasProps {
  preferencias: PreferenciasSala;
  onCambiar: (cambios: Partial<PreferenciasSala>) => void;
}

/**
 * En la pestaña Usuario: en qué idioma se ven los personajes, los nombres por
 * un lado y las descripciones (habilidades y recordatorios) por otro. Se
 * aplica al momento; con cuenta se guarda en el servidor.
 */
const PanelIdiomas = ({ preferencias, onCambiar }: PanelIdiomasProps) => {
  return (
    <>
    <fieldset aria-describedby="sala-pref-idiomas-ayuda" className="flex flex-col gap-4 border-t border-outline-ghost pt-6">
      <legend className="float-left mb-2 w-full text-sm text-on-surface-muted">Idioma de los personajes</legend>
      <div className="flex flex-col gap-1">
        <SelectorIdioma
          id="sala-pref-idioma-nombres"
          etiqueta="Nombres"
          valor={preferencias.idiomaNombres}
          onCambiar={(idiomaNombres) => onCambiar({ idiomaNombres })}
          className={campo}
          etiquetaClassName="text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <SelectorIdioma
          id="sala-pref-idioma-descripciones"
          etiqueta="Descripciones"
          valor={preferencias.idiomaDescripciones}
          onCambiar={(idiomaDescripciones) => onCambiar({ idiomaDescripciones })}
          className={campo}
          etiquetaClassName="text-sm"
        />
      </div>
      <p id="sala-pref-idiomas-ayuda" className="text-xs text-on-surface-muted">
        Para la hoja de personajes y el orden de noche.
      </p>
    </fieldset>
    <PanelTraduccionPropia preferencias={preferencias} onCambiar={onCambiar} />
    </>
  );
};

export default PanelIdiomas;
