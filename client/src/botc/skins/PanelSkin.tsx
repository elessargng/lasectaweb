import { Volume2 } from 'lucide-react';
import Deslizador from '../Deslizador';
import Interruptor from '../Interruptor';
import { botonIcono } from '../estilos';
import { RANGOS, type PreferenciasSala } from '../preferencias';
import { probarSonido, SONIDOS, type SonidoSkin } from '../sonidos';
import AjustesSkin, { type SkinesVisibles } from './AjustesSkin';

interface PanelSkinProps {
  skins: SkinesVisibles;
  /** Los sonidos de la partida que cambia la skin que se ve. */
  sonidos: SonidoSkin[];
  /** Si la skin que se ve trae sonido de ambiente. */
  conAmbiente: boolean;
  preferencias: PreferenciasSala;
  onCambiar: (cambios: Partial<PreferenciasSala>) => void;
  menosMovimiento: boolean;
}

/**
 * Pestaña Skin del panel lateral (solo si el narrador ha puesto una skin o hay una de
 * temporada): a mano, lo de la skin que está también en Preferencias. Qué skin se ve,
 * sus efectos animados, su ambiente (silenciarlo y su volumen) y los sonidos de la
 * partida que cambia, uno a uno, con «Escuchar». Se aplica al momento.
 */
const PanelSkin = ({ skins, sonidos, conAmbiente, preferencias, onCambiar, menosMovimiento }: PanelSkinProps) => {
  const nombres = SONIDOS.filter((s) => (sonidos as string[]).includes(s.id));
  return (
    <section aria-labelledby="sala-skin-titulo" className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <h2 id="sala-skin-titulo" className="rotulo">
        {skins.activa ? (
          <>
            Skin <span className="text-on-surface">{skins.activa}</span>
          </>
        ) : (
          'Skin'
        )}
      </h2>
      <AjustesSkin prefijo="sala-lateral" skins={skins} preferencias={preferencias} onCambiar={onCambiar} menosMovimiento={menosMovimiento} />

      {skins.activa && (conAmbiente || nombres.length > 0) && (
        <section aria-labelledby="sala-skin-sonidos" className="flex flex-col gap-3">
          <h3 id="sala-skin-sonidos" className="text-sm">
            Sonidos de la skin
          </h3>
          {conAmbiente && (
            <>
              <Interruptor
                id="sala-lateral-ambiente-skin"
                activo={preferencias.ambienteSkin}
                onCambiar={(ambienteSkin) => onCambiar({ ambienteSkin })}
                textoClassName="text-sm"
              >
                Sonido de ambiente
              </Interruptor>
              {preferencias.ambienteSkin && (
                <Deslizador
                  id="sala-lateral-volumen-ambiente"
                  etiqueta="Volumen del ambiente"
                  valor={preferencias.volumenAmbiente}
                  rango={RANGOS.volumenAmbiente}
                  unidad="%"
                  onCambiar={(volumenAmbiente) => onCambiar({ volumenAmbiente })}
                />
              )}
            </>
          )}
          {nombres.length > 0 && (
            <ul className="flex flex-col divide-y divide-outline-ghost rounded-[3px] border border-outline-ghost bg-background/40">
              {nombres.map(({ id, nombre }) => (
                <li key={id} className="flex items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <Interruptor
                      id={`sala-lateral-sonido-${id}`}
                      activo={preferencias.sonidos[id]}
                      onCambiar={(activo) => onCambiar({ sonidos: { ...preferencias.sonidos, [id]: activo } })}
                      textoClassName="text-sm"
                    >
                      {nombre}
                    </Interruptor>
                  </div>
                  <button type="button" onClick={() => probarSonido(id)} aria-label={`Escuchar: ${nombre}`} className={`${botonIcono} h-8 w-8`}>
                    <Volume2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-on-surface-muted">Lo mismo está en Preferencias, en Interfaz y en Sonido.</p>
        </section>
      )}
    </section>
  );
};

export default PanelSkin;
