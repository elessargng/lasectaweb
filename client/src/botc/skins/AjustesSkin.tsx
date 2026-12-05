import Interruptor from '../Interruptor';
import type { PreferenciasSala } from '../preferencias';

/** Qué skin hay: la del narrador (su nombre; '' si aún no ha llegado), la de temporada de hoy y la que se ve. */
export interface SkinesVisibles {
  deLaSala: string | null;
  temporada: string | null;
  activa: string | null;
}

interface AjustesSkinProps {
  /** Para los id: está a la vez en Preferencias y en el panel lateral. */
  prefijo: string;
  skins: SkinesVisibles;
  preferencias: PreferenciasSala;
  onCambiar: (cambios: Partial<PreferenciasSala>) => void;
  /** El sistema pide menos movimiento: la skin se ve quieta pase lo que pase. */
  menosMovimiento?: boolean;
}

/**
 * Qué skin se ve (la del narrador, o elegir la de temporada o la de siempre) y si se
 * mueve (efectos animados). En Preferencias > Interfaz y en la pestaña Skin del panel
 * lateral: son las mismas preferencias.
 */
const AjustesSkin = ({ prefijo, skins, preferencias, onCambiar, menosMovimiento = false }: AjustesSkinProps) => (
  <>
    {skins.deLaSala !== null ? (
      <p className="text-sm">
        {skins.deLaSala ? `El narrador ha puesto la skin ${skins.deLaSala}: la ven todos.` : 'El narrador ha puesto una skin: la ven todos.'}
      </p>
    ) : skins.temporada ? (
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm">Qué skin ves</legend>
        {[
          { valor: true, texto: `Skin de temporada (${skins.temporada})` },
          { valor: false, texto: 'Por defecto' },
        ].map((o) => (
          <label key={String(o.valor)} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name={`${prefijo}-skin-temporada`}
              checked={preferencias.skinTemporada === o.valor}
              onChange={() => onCambiar({ skinTemporada: o.valor })}
              className="accent-[var(--color-theme-main)]"
            />
            {o.texto}
          </label>
        ))}
      </fieldset>
    ) : (
      <p className="text-sm text-on-surface-muted">Ahora no hay ninguna skin: la sala se ve como siempre.</p>
    )}
    {skins.activa && (
      <div className="flex flex-col gap-1">
        <Interruptor
          id={`${prefijo}-efectos-skin`}
          activo={preferencias.efectosSkin}
          onCambiar={(efectosSkin) => onCambiar({ efectosSkin })}
          describedBy={`${prefijo}-efectos-skin-ayuda`}
          textoClassName="text-sm"
        >
          Efectos animados de la skin
        </Interruptor>
        <p id={`${prefijo}-efectos-skin-ayuda`} className="text-xs text-on-surface-muted">
          {menosMovimiento
            ? 'Tu sistema pide menos movimiento: la skin se ve quieta aunque esté activado.'
            : 'Desactivado, la skin se ve quieta: sin efectos ni vídeo de fondo. Si el sistema pide menos movimiento, siempre se ve quieta.'}
        </p>
      </div>
    )}
  </>
);

export default AjustesSkin;
