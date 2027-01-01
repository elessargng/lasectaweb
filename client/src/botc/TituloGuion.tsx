import { IconoLibroHechizos, IconoLuna, IconoPluma } from './IconosJuego';
import IconoBolsa from './IconoBolsa';
import ConAyuda from './ConAyuda';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type { TipoAviso } from './avisosConfig';
import DialogoBolsa from './DialogoBolsa';
import DialogoConfirmar from './DialogoConfirmar';
import MenuDesplegable, { type OpcionMenu } from './MenuDesplegable';
import PanelGuion, { ID_INTERRUPTOR_COMPLETO, type RecordatoriosNoche } from './PanelGuion';
import { botonIcono } from './estilos';
import { aspectoDeGuion, langDeGuion, nombreYVersion, usePredeterminados, type Genero, type GuionResuelto } from './guiones';
import type { AccionesBolsa, AccionesPreparacion, Distribucion, Reparto } from './useSala';

interface TituloGuionProps {
  guion: GuionResuelto | null;
  /** Las reglas propias del guion (Bootlegger), para la hoja de personajes. */
  bootlegger: string[];
  /** El narrador puede cambiar el guion (lo decide el servidor). */
  puedeCambiar: boolean;
  /** Cambiar el guion y repartir los personajes de la bolsa (ver AccionesPreparacion). */
  preparacion: Pick<AccionesPreparacion, 'guion' | 'asignarPersonajes'>;
  onError: (mensaje: string) => void;
  /** Idiomas (ids) en que se ven los nombres y las descripciones de los personajes. */
  idiomas: { nombres: string; descripciones: string; genero: Genero };
  onCambiarIdiomaDescripciones: (id: string) => void;
  /** Los recordatorios del orden de noche (solo el narrador); null si no se ven. */
  recordatorios: RecordatoriosNoche | null;
  /** La noche que se ve al abrir el orden de noche (ver PanelGuion). */
  nochePorDefecto: 'primera' | 'otras';
  /**
   * Preparar la bolsa (narradores, con guion): lo que lleva y el reparto; null si no se puede.
   * `puedeAsignar`: se pueden repartir los personajes (solo en la preparación).
   */
  bolsa: {
    bolsa: string[];
    distribucion: Distribucion;
    reparto: Reparto['bolsa'];
    npcs: string[];
    puedeAsignar: boolean;
    acciones: AccionesBolsa;
  } | null;
  /** Avisa al lector (al repartir los personajes de la bolsa). */
  onAnuncio: (tipo: TipoAviso, texto: string) => void;
  /**
   * La partida ya ha empezado (fichas, bolsa, votaciones o fase): cambiar de guion
   * limpia el grimorio, así que antes se pide confirmación.
   */
  partidaEmpezada: boolean;
  /** El reparto de la partida: va en la cabecera de la hoja mientras está abierta. */
  reparto: ReactNode;
  /** Se abre o se cierra la hoja (el reparto deja su sitio de siempre, que la hoja taparía). */
  onHojaAbierta: (abierta: boolean) => void;
  /** Aquí deja la sala cómo abrir o cerrar cada vista con su atajo (C, la hoja; O, el orden de noche). */
  alternarVistaRef?: RefObject<((v: VistaGuion) => void) | null>;
}

/** Lo que se abre en el panel del guion: la hoja de personajes o el orden de noche. */
export type VistaGuion = 'guion' | 'noche';
type Vista = VistaGuion;
const ID_BOTON: Record<Vista, string> = { guion: 'sala-boton-hoja', noche: 'sala-boton-noche' };
const ID_BOTON_BOLSA = 'sala-boton-bolsa';

/**
 * En el centro de la cabecera: el título del guion y sus iconos. La hoja de
 * personajes y el orden de noche (todos, si hay guion) se abren en un panel por
 * la derecha, sin tapar la plaza; uno a la vez. Para los narradores, preparar la
 * bolsa (una bolsa; con guion) y cambiar el guion (una pluma): uno de los tres
 * por defecto o un JSON del disco.
 */
const TituloGuion = ({
  guion,
  bootlegger,
  puedeCambiar,
  preparacion,
  onError,
  idiomas,
  onCambiarIdiomaDescripciones,
  bolsa,
  onAnuncio,
  recordatorios,
  nochePorDefecto,
  partidaEmpezada,
  reparto,
  onHojaAbierta,
  alternarVistaRef,
}: TituloGuionProps) => {
  const [preparandoBolsa, setPreparandoBolsa] = useState(false);
  const predeterminados = usePredeterminados();
  const [vista, setVista] = useState<Vista | null>(null);
  // Resumido (sin las habilidades) o completo; al cerrar, vuelve a resumido
  const [completo, setCompleto] = useState(false);
  const archivoRef = useRef<HTMLInputElement>(null);
  const aspecto = guion && aspectoDeGuion(guion);
  const titulo = nombreYVersion(guion?.nombre ?? '');
  const hojaAbierta = !!(vista && guion);
  useEffect(() => onHojaAbierta(hojaAbierta), [hojaAbierta, onHojaAbierta]);

  // Al cerrar, el foco vuelve al botón que lo abrió.
  const cerrar = useCallback(() => {
    setVista((actual) => {
      if (actual) window.setTimeout(() => document.getElementById(ID_BOTON[actual])?.focus(), 0);
      return null;
    });
    setCompleto(false);
  }, []);
  const alternar = (v: Vista) => {
    if (vista === v) setCompleto(false);
    setVista(vista === v ? null : v);
  };

  // Con el atajo, en tres pasos: se abre en resumido (el foco va a su título), luego se
  // pasa a completo y, a la tercera, se cierra (el foco vuelve a su botón, porque el panel
  // desaparece y con él quizá el foco)
  useEffect(() => {
    if (!alternarVistaRef) return;
    alternarVistaRef.current = (v) => {
      if (!guion) return;
      if (vista !== v) {
        setVista(v);
        setCompleto(false);
      } else if (!completo) {
        setCompleto(true);
        // El foco, a su interruptor: el lector anuncia «Completo, activado»
        window.setTimeout(() => document.getElementById(ID_INTERRUPTOR_COMPLETO)?.focus(), 0);
      } else cerrar();
    };
    return () => {
      alternarVistaRef.current = null;
    };
  }, [alternarVistaRef, guion, vista, completo, cerrar]);

  // El servidor interpreta y resuelve el guion (y limpia el grimorio): aquí solo se dice
  // cuál (o se manda el JSON). Con la partida empezada, antes se confirma (pendiente).
  type DatosGuion = { predeterminado: string } | { json: string; archivo: string };
  const [pendiente, setPendiente] = useState<{ datos: DatosGuion; nombre: string } | null>(null);
  const cambiar = async (datos: DatosGuion, nombre: string) => {
    if (partidaEmpezada) {
      setPendiente({ datos, nombre });
      return false;
    }
    const r = await preparacion.guion(datos);
    if (!r.ok) onError(r.error);
    return false;
  };

  const cargarArchivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (archivo) await cambiar({ json: await archivo.text(), archivo: archivo.name }, archivo.name);
  };

  const opciones: OpcionMenu[] = [
    ...(predeterminados ?? []).map((p) => ({
      id: p.id,
      etiqueta: p.nombre,
      marcada: guion?.nombre === p.nombre && guion.autor === p.autor,
      abreDialogo: partidaEmpezada,
      elegir: () => cambiar({ predeterminado: p.id }, p.nombre),
    })),
    { id: 'archivo', etiqueta: 'Cargar desde archivo…', elegir: () => archivoRef.current?.click() },
  ];

  // «que» es lo que se ve o se cierra, para la ayuda: «la hoja de personajes»
  const botonVista = (v: Vista, etiqueta: string, que: string, icono: ReactNode) => (
    <ConAyuda texto={`${vista === v ? 'Cerrar' : 'Ver'} ${que}`} alinear="izquierda">
      <button
        id={ID_BOTON[v]}
        type="button"
        aria-label={etiqueta}
        aria-expanded={vista === v}
        aria-controls={vista === v ? 'sala-panel-guion' : undefined}
        onClick={() => alternar(v)}
        className={botonIcono}
      >
        {icono}
      </button>
    </ConAyuda>
  );

  return (
    <div className="flex min-w-0 items-center gap-1">
      {guion ? (
        // Una cartela de pergamino con filo de latón (sala-cartela, en botc.css): el nombre
        // (y su versión, si acaba con una) y, debajo, el autor en pequeño, en tinta, como en
        // la hoja del guion. Una skin puede cambiarla entera (data-v-cartela, en botc.css):
        // la versión como pegatina y el autor al lado.
        <div className="mr-1 flex min-w-0 items-center px-1">
          <p
            className="sala-cartela flex min-w-0 flex-col items-center gap-0.5 text-center leading-none"
            // En las ediciones oficiales, del color de su logo; si no, el lacre de la hoja (botc.css)
            style={aspecto ? ({ '--titulo-guion-color': aspecto.color } as CSSProperties) : undefined}
          >
            <span className="sala-cartela-nombre flex min-w-0 max-w-full items-baseline gap-[0.3em]" lang={guion.edicion ? 'en' : undefined}>
              {/* En LHF Unlovable, como los títulos del juego */}
              <span className="sala-titulo-guion truncate font-guion text-2xl">{titulo.nombre}</span>
              {titulo.version && <span className="sala-cartela-version shrink-0 font-guion text-2xl">{titulo.version}</span>}
            </span>
            {guion.autor && (
              <span className="sala-cartela-autor truncate font-ui text-[0.56rem] font-semibold uppercase tracking-[0.2em] text-hoja-cuerpo">
                <span className="sr-only">, </span>
                por {guion.autor}
              </span>
            )}
          </p>
        </div>
      ) : (
        <p className="truncate px-2 font-ui text-sm italic tracking-wide text-on-surface-muted">Sin guion</p>
      )}
      {guion && (
        <>
          {botonVista('guion', 'Hoja de personajes', 'la hoja de personajes', <IconoLibroHechizos size={20} />)}
          {botonVista('noche', 'Orden de noche', 'el orden de noche', <IconoLuna size={20} />)}
        </>
      )}
      {bolsa && (
        <ConAyuda texto="Preparar la bolsa de personajes" alinear="izquierda">
          <button
            id={ID_BOTON_BOLSA}
            type="button"
            aria-label="Preparar la bolsa"
            aria-haspopup="dialog"
            onClick={() => setPreparandoBolsa(true)}
            className={botonIcono}
          >
            <IconoBolsa size={20} />
          </button>
        </ConAyuda>
      )}
      {puedeCambiar && (
        <>
          <MenuDesplegable
            id="sala-menu-guion"
            etiqueta="Cambiar de guion"
            ayuda="Cambiar de guion"
            boton={<IconoPluma size={20} />}
            botonClassName={botonIcono}
            opciones={opciones}
          />
          <input
            ref={archivoRef}
            type="file"
            accept=".json,application/json"
            onChange={cargarArchivo}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />
        </>
      )}

      {pendiente && (
        <DialogoConfirmar
          titulo="Cambiar de guion"
          confirmar="Cambiar y limpiar"
          onConfirmar={() => preparacion.guion(pendiente.datos)}
          onCerrar={() => setPendiente(null)}
        >
          Para jugar con <span lang={langDeGuion('predeterminado' in pendiente.datos ? pendiente.datos.predeterminado : undefined)}>{pendiente.nombre}</span> se limpia el grimorio: se borra el registro de
          votaciones, las fichas vuelven a como estaban al principio, la bolsa se vacía y la partida vuelve a la
          preparación. Los jugadores siguen en sus asientos.
        </DialogoConfirmar>
      )}

      {preparandoBolsa && bolsa && (
        <DialogoBolsa
          bolsa={bolsa.bolsa}
          distribucion={bolsa.distribucion}
          reparto={bolsa.reparto}
          npcs={bolsa.npcs}
          puedeAsignar={bolsa.puedeAsignar}
          acciones={bolsa.acciones}
          asignar={preparacion.asignarPersonajes}
          onRepartido={() => onAnuncio('bolsa', 'Personajes repartidos.')}
          onCerrar={() => setPreparandoBolsa(false)}
        />
      )}

      {vista && guion && (
        <div id="sala-panel-guion" className="contents">
          <PanelGuion
            vista={vista}
            guion={guion}
            bootlegger={bootlegger}
            idiomas={idiomas}
            recordatorios={recordatorios}
            nochePorDefecto={nochePorDefecto}
            onCambiarIdiomaDescripciones={onCambiarIdiomaDescripciones}
            onCerrar={cerrar}
            reparto={reparto}
            completo={completo}
            onCompleto={setCompleto}
          />
        </div>
      )}
    </div>
  );
};

export default TituloGuion;
