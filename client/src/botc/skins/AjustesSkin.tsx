import Interruptor from '../Interruptor';
import type { PreferenciasSala } from '../preferencias';

/** Qué skin hay: la de la sala (su nombre; '' si aún no ha llegado; null: la de por defecto) y la que se ve. */
export interface SkinesVisibles {
  deLaSala: string | null;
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
 * Qué skin se ve (la de la sala, que la ven todos, o la de por defecto) y si se
 * mueve (efectos animados). En Preferencias > Interfaz y en la pestaña Skin del panel
 * lateral: son las mismas preferencias.
 */
const AjustesSkin = ({ prefijo, skins, preferencias, onCambiar, menosMovimiento = false }: AjustesSkinProps) => (
  <>
    {skins.deLaSala !== null ? (
      <p className="text-sm">
        {skins.deLaSala ? `La sala tiene la skin ${skins.deLaSala}: la ven todos. La cambia el narrador.` : 'La sala tiene una skin: la ven todos. La cambia el narrador.'}
      </p>
    ) : (
      <p className="text-sm text-on-surface-muted">La sala tiene la skin por defecto. La cambia el narrador.</p>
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
