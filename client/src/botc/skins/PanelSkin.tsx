import Deslizador from '../Deslizador';
import Interruptor from '../Interruptor';
import { RANGOS, type PreferenciasSala } from '../preferencias';
import AjustesSkin, { type SkinesVisibles } from './AjustesSkin';

/** «a», «a y b», «a, b y c». */
const enLista = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

interface PanelSkinProps {
  skins: SkinesVisibles;
  /** Si la skin que se ve trae sonidos propios de la partida (gong, votos…). */
  conSonidos: boolean;
  /** El nombre de la mano que impone la skin, si impone una («propia»: una suya, subida). */
  mano: string | null;
  /** Con una mano propia que no trae todos los gestos, los que sí trae (sus nombres); los demás se ven con la mano de cada uno. */
  gestosPropios?: string[];
  /** Si la skin que se ve trae sonido de ambiente. */
  conAmbiente: boolean;
  preferencias: PreferenciasSala;
  onCambiar: (cambios: Partial<PreferenciasSala>) => void;
  menosMovimiento: boolean;
}

/**
 * Pestaña Skin del panel lateral (solo si el narrador ha puesto una skin o hay una de
 * temporada): a mano, lo de la skin que está también en Preferencias. Qué skin se ve,
 * sus efectos animados, su ambiente (silenciarlo y su volumen) y el volumen de los
 * efectos de sonido que trae; y, si impone una mano, cuál. Se aplica al momento.
 */
const PanelSkin = ({ skins, conSonidos, mano, gestosPropios, conAmbiente, preferencias, onCambiar, menosMovimiento }: PanelSkinProps) => {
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

      {skins.activa && mano && (
        <p className="text-sm">
          {mano !== 'propia'
            ? `Con esta skin, todas las manos se ven como «${mano}».`
            : gestosPropios?.length
              ? `Con esta skin, estos gestos se ven con la mano propia de la skin: ${enLista(gestosPropios)}. Los demás, con la tuya.`
              : 'Con esta skin, todas las manos se ven con la mano propia de la skin.'}
        </p>
      )}

      {skins.activa && (conAmbiente || conSonidos) && (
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
          {conSonidos && (
            <Deslizador
              id="sala-lateral-volumen-sonidos-skin"
              etiqueta="Volumen de los efectos de sonido"
              valor={preferencias.volumenSonidosSkin}
              rango={RANGOS.volumenSonidosSkin}
              unidad="%"
              ayuda="Los sonidos de la partida que trae la skin (su gong, sus votos…). Al 0 %, no suenan."
              onCambiar={(volumenSonidosSkin) => onCambiar({ volumenSonidosSkin })}
            />
          )}
          <p className="text-xs text-on-surface-muted">Lo mismo está en Preferencias, en Interfaz y en Sonido.</p>
        </section>
      )}
    </section>
  );
};

export default PanelSkin;
