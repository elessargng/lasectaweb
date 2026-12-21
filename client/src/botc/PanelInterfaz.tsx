import Interruptor from './Interruptor';
import AjustesSkin from './skins/AjustesSkin';
import Deslizador from './Deslizador';
import FichaRedonda from './FichaRedonda';
import Mano from './Mano';
import VistaPreviaJugador from './VistaPreviaJugador';
import type { CSSProperties, ReactNode } from 'react';
import { Dices, MessageSquare, Phone } from 'lucide-react';
import { IconoLlamadaBotc, IconoMensajeBotc } from './BotonesContacto';
import { ICONOS_LLAMADA } from './llamadaBotc';
import { imagenSilla, ESTILOS_CALAVERA, ESTILOS_DESPERTAR, ESTILOS_ENTENDIDO, ESTILOS_MANO, ESTILOS_SILLA, ESTILOS_VOTO, MarcasContexto, type EstiloSilla } from './marcas';
import IconoDespertar from './IconoDespertar';
import type { TamanosPlaza } from './Plaza';
import { RANGOS, type ModoCiudad, type PreferenciasSala } from './preferencias';
import { esFondoVideo, FONDOS, rutaFondo, type PreferenciaFondo } from './fondos';
import { useDeSerie } from './skins/deSerie';
import VelaVoto from './VelaVoto';
import Galaxy from '../components/Galaxy';
import { COLORES_CIELO, propsGalaxy } from './cielo';
import { useManoSkin } from './skins/variables';

interface ElegirEstiloProps<T extends string> {
  id: string;
  leyenda: string;
  estilos: readonly { id: T; nombre: string; descripcion: string }[];
  valor: T;
  onCambiar: (valor: T) => void;
  /** El dibujo de cada estilo (no se lee: lo dice su nombre). */
  muestra: (estilo: T) => ReactNode;
  /** Una explicación bajo la leyenda (se lee como descripción del grupo). */
  ayuda?: string;
}

/**
 * Elegir un estilo de dibujo: botones de opción (se recorren con las flechas)
 * con su muestra sobre una ficha; el elegido, con filo de latón.
 */
function ElegirEstilo<T extends string>({ id, leyenda, estilos, valor, onCambiar, muestra, ayuda }: ElegirEstiloProps<T>) {
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={ayuda ? `${id}-ayuda` : undefined}>
      <legend className="campo-etiqueta">{leyenda}</legend>
      {ayuda && (
        <p id={`${id}-ayuda`} className="-mt-1 text-xs text-on-surface-muted">
          {ayuda}
        </p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-2">
        {estilos.map((e) => (
          <div key={e.id}>
            <input
              id={`${id}-${e.id}`}
              type="radio"
              name={id}
              value={e.id}
              checked={valor === e.id}
              onChange={() => onCambiar(e.id)}
              aria-describedby={`${id}-${e.id}-desc`}
              className="peer sr-only"
            />
            <label
              htmlFor={`${id}-${e.id}`}
              className="flex h-full cursor-pointer flex-col items-center gap-2 rounded-[3px] border border-outline-ghost bg-background/50 px-2 pb-2.5 pt-4 text-center transition-colors hover:border-gold/45 peer-checked:border-gold peer-checked:bg-theme-container peer-checked:shadow-[0_0_16px_rgba(var(--gold-rgb),0.18),inset_0_1px_0_rgba(var(--gold-rgb),0.25)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-theme-main motion-reduce:transition-none"
            >
              <span aria-hidden="true" className="block [--sala-ficha:3.5rem]">
                {muestra(e.id)}
              </span>
              <span className="font-ui text-xs font-semibold tracking-wide text-on-surface-bright">{e.nombre}</span>
              <span id={`${id}-${e.id}-desc`} className="text-xs leading-tight text-on-surface-muted">
                {e.descripcion}
              </span>
            </label>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * La mano levantada cuando la skin que se ve pone una (un estilo o una propia): no
 * se elige, se ve la suya. La elegida se guarda y vuelve al quitar la skin.
 */
const ManoDeLaSkin = ({ skin }: { skin: string | null }) => {
  const manoSkin = useManoSkin();
  return (
    <div className="flex flex-col gap-2">
      <p className="campo-etiqueta">Mano levantada</p>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="relative block shrink-0 [--sala-ficha:3.5rem]">
          <FichaRedonda />
          <Mano forma="palma" estilo={manoSkin ?? undefined} conSkin className="absolute -right-[8%] -top-[12%] w-[55%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]" />
        </span>
        <p className="text-xs text-on-surface-muted">
          La pone la skin {skin} mientras la veas. La que tenías elegida vuelve al quitarla.
        </p>
      </div>
    </div>
  );
};

/** Cuándo sale la ciudad de la plaza (en el orden de preferencias.ts, MODOS_CIUDAD). */
const MODOS_CIUDAD_TEXTO: { id: ModoCiudad; etiqueta: string; descripcion: string }[] = [
  {
    id: 'cambios',
    etiqueta: 'Al cambiar de fase',
    descripcion: 'Aparece al caer la noche y al amanecer, hace el cambio y se desvanece.',
  },
  { id: 'siempre', etiqueta: 'Siempre', descripcion: 'Está a la vista todo el rato y cambia con la fase.' },
  { id: 'nunca', etiqueta: 'Desactivada', descripcion: 'No sale.' },
];

/** La muestra de «Al azar»: una ficha con unos dados de latón. */
const MuestraAzar = () => (
  <span className="relative block">
    <FichaRedonda />
    <Dices size="55%" strokeWidth={1.5} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-hoja-tinta" />
  </span>
);

/** Dónde va cada estrella de la muestra de unos colores del cielo (en %, y su tamaño en px). */
const ESTRELLAS_MUESTRA = [
  [14, 30, 3],
  [32, 68, 2],
  [50, 22, 4],
  [66, 58, 2],
  [82, 32, 3],
  [24, 84, 2],
  [74, 82, 3],
  [44, 48, 2],
] as const;

/** La muestra de unos colores del cielo: un trozo de noche con estrellas de esos colores. */
const MuestraColoresCielo = ({ colores }: { colores: readonly string[] }) => (
  <span className="relative block aspect-[2/1] w-20 overflow-hidden rounded-[3px] bg-[radial-gradient(ellipse_at_center,#141a33,#05060d)]">
    {ESTRELLAS_MUESTRA.map(([x, y, lado], i) => {
      const color = colores[i % colores.length];
      return (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: lado,
            height: lado,
            background: color,
            boxShadow: `0 0 ${lado * 2}px ${color}`,
          }}
        />
      );
    })}
  </span>
);

interface PanelInterfazProps {
  /** Para la vista previa: el nombre con el que apareces en la sala. */
  nombre: string;
  preferencias: PreferenciasSala;
  /** Tamaños con los que se pinta ahora la plaza (los automáticos, si lo son). */
  tamanosPlaza: TamanosPlaza | null;
  /** El fondo de la sala (del guion o del narrador), con su dirección completa, o null. */
  fondoDeLaSala: string | null;
  /**
   * Las skins: la de la sala (su nombre; '' mientras llega; null si no hay), la que
   * se ve y si pone su fondo.
   */
  skins: { deLaSala: string | null; activa: string | null; conFondo: boolean; conSilla: boolean; conMano: boolean; sinCielo: boolean };
  onCambiar: (cambios: Partial<PreferenciasSala>) => void;
}

/** Arriba del todo: qué skin se ve (la de la sala o la de por defecto) y sus efectos. */
const ElegirSkin = ({ skins, preferencias, onCambiar }: Pick<PanelInterfazProps, 'skins' | 'preferencias' | 'onCambiar'>) => (
  <section aria-labelledby="sala-pref-skin-titulo" className="flex flex-col gap-3">
    <h3 id="sala-pref-skin-titulo" className="text-sm">
      Skin
    </h3>
    <AjustesSkin prefijo="sala-pref" skins={skins} preferencias={preferencias} onCambiar={onCambiar} />
  </section>
);

/**
 * Pestaña Interfaz: cómo ves la sala (avatares y fichas), con una vista previa
 * arriba. Los cambios se aplican al momento; con cuenta se guardan en el servidor.
 */
/** Un fondo en pequeño (el de La Secta, de la skin de serie: al llegar, se pinta). */
const MuestraFondo = ({ fondo, deLaSala }: { fondo: PreferenciaFondo; deLaSala: string | null }) => {
  useDeSerie();
  const ruta = rutaFondo(fondo, deLaSala);
  const clase = 'block aspect-[2/1] w-20 rounded-[3px] object-cover';
  // El de la sala puede ser un vídeo: quieto, su primer fotograma
  if (esFondoVideo(ruta)) return <video src={ruta} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} className={clase} />;
  return <img src={ruta || undefined} alt="" loading="lazy" className={clase} />;
};

/** Una silla como en el asiento de arriba a la derecha de la plaza (la de comedor, de la skin de serie). */
const MuestraSilla = ({ silla }: { silla: EstiloSilla }) => {
  useDeSerie();
  return (
    <img
      src={imagenSilla(silla, 'arriba-izquierda') || undefined}
      alt=""
      className="sala-retrato block h-[var(--sala-ficha)] w-[var(--sala-ficha)] -scale-x-100 rounded-[3px] object-cover"
    />
  );
};

const PanelInterfaz = ({ nombre, preferencias, tamanosPlaza, fondoDeLaSala, skins, onCambiar }: PanelInterfazProps) => (
  <div className="flex flex-col gap-6">
    <ElegirSkin skins={skins} preferencias={preferencias} onCambiar={onCambiar} />
    <div className="flex flex-col gap-1">
      <Interruptor
        id="sala-pref-llamada-botc"
        activo={preferencias.llamadaBotc}
        onCambiar={(llamadaBotc) => onCambiar({ llamadaBotc })}
        describedBy="sala-pref-llamada-botc-ayuda"
        textoClassName="text-sm"
      >
        Llamada estilo botc.app
      </Interruptor>
      <p id="sala-pref-llamada-botc-ayuda" className="text-xs text-on-surface-muted">
        Los botones de llamar y de mandar un mensaje no salen al pasar el ratón por el
        cuadro de cada uno: pulsa Intro y salen en los cuadros de todos los jugadores y del narrador; vuelve a
        pulsarla, o Escape, para quitarlos.
      </p>
    </div>
    <ElegirEstilo
      id="sala-pref-iconos-llamada"
      leyenda="Iconos de llamar y de mandar un mensaje"
      estilos={ICONOS_LLAMADA}
      valor={preferencias.iconosLlamada}
      onCambiar={(iconosLlamada) => onCambiar({ iconosLlamada })}
      muestra={(iconos) => (
        // Los dos, como en los cuadros: en latón
        <span className="flex items-center gap-2 text-gold-bright">
          {iconos === 'botc' ? (
            <>
              <span className="block h-7 w-7"><IconoLlamadaBotc /></span>
              <span className="block h-7 w-7"><IconoMensajeBotc /></span>
            </>
          ) : (
            <>
              <MessageSquare className="h-7 w-7" strokeWidth={2.25} />
              <Phone className="h-7 w-7" strokeWidth={2.25} />
            </>
          )}
        </span>
      )}
    />
    {/* La vista previa, con los tamaños de la plaza (un jugador se ve así) */}
    <div
      style={
        tamanosPlaza
          ? ({ '--sala-avatar': `${tamanosPlaza.avatar}px`, '--sala-ficha': `${tamanosPlaza.ficha}px` } as CSSProperties)
          : undefined
      }
    >
      <VistaPreviaJugador nombre={nombre} />
    </div>
    <Deslizador
      id="sala-pref-tamano"
      etiqueta="Tamaño de los avatares"
      valor={preferencias.tamanoAvatar}
      rango={RANGOS.tamanoAvatar}
      onCambiar={(tamanoAvatar) => onCambiar({ tamanoAvatar })}
      automatico={{
        activo: preferencias.avatarAuto,
        actual: tamanosPlaza?.avatar ?? preferencias.tamanoAvatar,
        explicacion: 'según el tamaño de la plaza y el número de asientos',
        onCambiar: (avatarAuto) => onCambiar({ avatarAuto }),
      }}
    />
    <Deslizador
      id="sala-pref-ficha"
      etiqueta="Tamaño de las fichas"
      valor={preferencias.tamanoFicha}
      rango={RANGOS.tamanoFicha}
      onCambiar={(tamanoFicha) => onCambiar({ tamanoFicha })}
      automatico={{
        activo: preferencias.fichaAuto,
        actual: tamanosPlaza?.ficha ?? preferencias.tamanoFicha,
        explicacion: 'en proporción al tamaño de los avatares',
        onCambiar: (fichaAuto) => onCambiar({ fichaAuto }),
      }}
    />
    <Deslizador
      id="sala-pref-separacion"
      etiqueta="Distancia de la ficha al cuadro"
      valor={preferencias.distanciaFicha}
      rango={RANGOS.distanciaFicha}
      unidad="%"
      ayuda="Al mínimo, la ficha queda en el centro del cuadro; al máximo, entera fuera, hacia el centro de la plaza."
      onCambiar={(distanciaFicha) => onCambiar({ distanciaFicha })}
    />
    <ElegirEstilo
      id="sala-pref-fondo"
      leyenda="Fondo de la sala"
      ayuda={
        skins.conFondo
          ? `Solo cambia lo que ves tú. Ahora manda el fondo de la skin ${skins.activa}.`
          : 'Solo cambia lo que ves tú.'
      }
      estilos={FONDOS}
      valor={preferencias.fondo}
      onCambiar={(fondo) => onCambiar({ fondo })}
      muestra={(fondo) => (
        // Cada fondo en pequeño (el del guion, el que tiene ahora la sala)
        <MuestraFondo fondo={fondo} deLaSala={fondoDeLaSala} />
      )}
    />
    <ElegirEstilo
      id="sala-pref-calavera"
      leyenda="Calavera de las nominaciones"
      estilos={ESTILOS_CALAVERA}
      valor={preferencias.calavera}
      onCambiar={(calavera) => onCambiar({ calavera })}
      muestra={(calavera) =>
        calavera === 'azar' ? (
          <MuestraAzar />
        ) : (
          // La ficha marcada, con esta calavera
          <MarcasContexto.Provider value={{ calavera, mano: 'laton', silla: 'clasica', voto: 'vela' }}>
            <FichaRedonda marcado />
          </MarcasContexto.Provider>
        )
      }
    />
    {skins.conMano ? (
      <ManoDeLaSkin skin={skins.activa} />
    ) : (
      <ElegirEstilo
        id="sala-pref-mano"
        leyenda="Mano levantada"
        ayuda="Es tu mano: todos la ven así. Las de los demás se ven como las haya elegido cada uno."
        estilos={ESTILOS_MANO}
        valor={preferencias.mano}
        onCambiar={(mano) => onCambiar({ mano })}
        muestra={(mano) =>
          mano === 'azar' ? (
            <MuestraAzar />
          ) : (
            // Como en la plaza: sobre la esquina de arriba a la derecha de la ficha
            <span className="relative block">
              <FichaRedonda />
              <Mano forma="palma" estilo={mano} className="absolute -right-[8%] -top-[12%] w-[55%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]" />
            </span>
          )
        }
      />
    )}
    <ElegirEstilo
      id="sala-pref-voto"
      leyenda="Voto de los muertos"
      estilos={ESTILOS_VOTO}
      valor={preferencias.voto}
      onCambiar={(voto) => onCambiar({ voto })}
      muestra={(voto) =>
        // Un muerto que ya ha gastado su voto, con este estilo: como en el asiento de las
        // 12, su ficha y, hacia la plaza (abajo), su vela apagada; o el círculo en el sudario
        voto === 'vela' ? (
          <span className="flex flex-col items-center">
            <MarcasContexto.Provider value={{ calavera: 'clasica', mano: 'laton', silla: 'clasica', voto }}>
              <FichaRedonda muerto votoGastado />
            </MarcasContexto.Provider>
            <VelaVoto encendida={false} className="aspect-[60/64] w-[calc(var(--sala-ficha)*0.5)] drop-shadow-[0_2px_2px_rgba(0,0,0,0.7)]" />
          </span>
        ) : (
          <MarcasContexto.Provider value={{ calavera: 'clasica', mano: 'laton', silla: 'clasica', voto }}>
            <FichaRedonda muerto votoGastado />
          </MarcasContexto.Provider>
        )
      }
    />
    <ElegirEstilo
      id="sala-pref-despertar"
      leyenda="Icono del despertar"
      ayuda="Sobre la ficha, de noche, cuando el narrador te despierta (y a él, en las de los despertados). Con algo sin ver, se anima; así sale aquí."
      estilos={ESTILOS_DESPERTAR}
      valor={preferencias.iconoDespertar}
      onCambiar={(iconoDespertar) => onCambiar({ iconoDespertar })}
      muestra={(estilo) => (
        // Sobre la ficha, como en la plaza, con algo nuevo
        <span className="relative block">
          <FichaRedonda />
          <span className="absolute inset-0 flex items-center justify-center">
            <IconoDespertar nueva estilo={estilo} className="w-[72%]" />
          </span>
        </span>
      )}
    />
    <ElegirEstilo
      id="sala-pref-entendido"
      leyenda="Icono de «Entendido»"
      ayuda="Sustituye al del despertar cuando el jugador contesta «Entendido» (y el narrador aún no le ha vuelto a escribir)."
      estilos={ESTILOS_ENTENDIDO}
      valor={preferencias.iconoEntendido}
      onCambiar={(iconoEntendido) => onCambiar({ iconoEntendido })}
      muestra={(estilo) => (
        <span className="relative block">
          <FichaRedonda />
          <span className="absolute inset-0 flex items-center justify-center">
            <IconoDespertar nueva={false} entendido estiloEntendido={estilo} className="w-[72%]" />
          </span>
        </span>
      )}
    />
    <ElegirEstilo
      id="sala-pref-silla"
      leyenda="Silla de los asientos libres"
      estilos={ESTILOS_SILLA}
      valor={preferencias.silla}
      onCambiar={(silla) => onCambiar({ silla })}
      ayuda={skins.conSilla ? `Ahora manda la silla de la skin ${skins.activa}.` : undefined}
      muestra={(silla) =>
        silla === 'azar' ? (
          <MuestraAzar />
        ) : (
          // Como en el asiento de arriba a la derecha de la plaza (en espejo), en su marco de retrato
          <MuestraSilla silla={silla} />
        )
      }
    />
    <fieldset className="flex flex-col gap-2" aria-describedby="sala-pref-ciudad-ayuda">
      <legend className="campo-etiqueta">Ciudad animada en la plaza</legend>
      <p id="sala-pref-ciudad-ayuda" className="-mt-1 text-xs text-on-surface-muted">
        La ciudad con la torre del reloj en el centro de la plaza, con su atardecer y su amanecer.
      </p>
      {MODOS_CIUDAD_TEXTO.map((m) => (
        // El nombre de la opción es solo su etiqueta; lo que hace, su descripción (se lee después)
        <div key={m.id} className="flex items-start gap-2 text-sm">
          <input
            id={`sala-pref-ciudad-${m.id}`}
            type="radio"
            name="sala-pref-ciudad"
            checked={preferencias.ciudad === m.id}
            onChange={() => onCambiar({ ciudad: m.id })}
            aria-describedby={`sala-pref-ciudad-${m.id}-ayuda`}
            className="mt-1 accent-[var(--color-theme-main)]"
          />
          <div>
            <label htmlFor={`sala-pref-ciudad-${m.id}`}>{m.etiqueta}</label>
            <p id={`sala-pref-ciudad-${m.id}-ayuda`} className="text-xs text-on-surface-muted">
              {m.descripcion}
            </p>
          </div>
        </div>
      ))}
    </fieldset>
    {/* Solo con la ciudad: sin ella no hay poblado que quitar */}
    {preferencias.ciudad !== 'nunca' && (
      <div className="flex flex-col gap-1">
        <Interruptor
          id="sala-pref-poblado"
          activo={preferencias.pobladoCabecera}
          onCambiar={(pobladoCabecera) => onCambiar({ pobladoCabecera })}
          describedBy="sala-pref-poblado-ayuda"
          textoClassName="text-sm"
        >
          Poblado en la ciudad
        </Interruptor>
        <p id="sala-pref-poblado-ayuda" className="text-xs text-on-surface-muted">
          Las casas y la torre del reloj. Desactivado, solo se ve el cielo, con el sol, la luna y las aves.
        </p>
      </div>
    )}
    <div className="flex flex-col gap-1">
      <Interruptor
        id="sala-pref-cielo"
        activo={preferencias.cieloEstrellado}
        onCambiar={(cieloEstrellado) => onCambiar({ cieloEstrellado })}
        describedBy="sala-pref-cielo-ayuda"
        textoClassName="text-sm"
      >
        Cielo estrellado de noche
      </Interruptor>
      <p id="sala-pref-cielo-ayuda" className="text-xs text-on-surface-muted">
        {skins.sinCielo
          ? `Ahora la skin ${skins.activa} lo quita: no se ve aunque esté activado.`
          : 'Las estrellas que giran detrás de la sala mientras es de noche. Desactivado, no se ven.'}
      </p>
    </div>
    {/* Solo con el cielo: sin él no hay estrellas que ajustar */}
    {preferencias.cieloEstrellado && (
      <>
        {/* La vista previa: el cielo como se verá de noche */}
        <div
          aria-hidden="true"
          className="h-32 overflow-hidden rounded-[3px] border border-outline-ghost bg-[radial-gradient(ellipse_at_center,#141a33,#05060d)]"
        >
          <Galaxy {...propsGalaxy(preferencias)} />
        </div>
        <ElegirEstilo
          id="sala-pref-colores-cielo"
          leyenda="Colores de las estrellas"
          estilos={COLORES_CIELO}
          valor={preferencias.coloresCielo}
          onCambiar={(coloresCielo) => onCambiar({ coloresCielo })}
          muestra={(id) => <MuestraColoresCielo colores={COLORES_CIELO.find((c) => c.id === id)?.colores ?? []} />}
        />
        <Deslizador
          id="sala-pref-velocidad-cielo"
          etiqueta="Velocidad de las estrellas"
          valor={preferencias.velocidadCielo}
          rango={RANGOS.velocidadCielo}
          unidad="%"
          ayuda="Al 100 %, como de costumbre; al mínimo, quietas: ni giran ni parpadean."
          onCambiar={(velocidadCielo) => onCambiar({ velocidadCielo })}
        />
        <Deslizador
          id="sala-pref-densidad-cielo"
          etiqueta="Densidad de estrellas"
          valor={preferencias.densidadCielo}
          rango={RANGOS.densidadCielo}
          unidad="%"
          ayuda="Al 100 %, como de costumbre; más, un cielo más poblado de estrellas más pequeñas."
          onCambiar={(densidadCielo) => onCambiar({ densidadCielo })}
        />
        <Deslizador
          id="sala-pref-brillo-cielo"
          etiqueta="Brillo de las estrellas"
          valor={preferencias.brilloCielo}
          rango={RANGOS.brilloCielo}
          unidad="%"
          ayuda="Al 100 %, como de costumbre."
          onCambiar={(brilloCielo) => onCambiar({ brilloCielo })}
        />
        <Deslizador
          id="sala-pref-parpadeo-cielo"
          etiqueta="Parpadeo de las estrellas"
          valor={preferencias.parpadeoCielo}
          rango={RANGOS.parpadeoCielo}
          unidad="%"
          ayuda="Al mínimo, no parpadean; al máximo, se apagan y se encienden del todo."
          onCambiar={(parpadeoCielo) => onCambiar({ parpadeoCielo })}
        />
      </>
    )}
  </div>
);

export default PanelInterfaz;
