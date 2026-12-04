import { BookOpen, Maximize2, Minimize2, UserPlus, X } from 'lucide-react';
import EnviarGrimorio, { PERSONAJES_GRIMORIO } from './EnviarGrimorio';
import { identidadDe } from './fichas';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { asientosElegibles, enumerar, nombreDeAsiento, type Frase } from './despertar';
import { FraseVista, NombreAsiento, NombresAsiento } from './NombreAsiento';
import { botonPrincipal, botonSecundario } from './estilos';
import type { PersonajeMostrado } from './guiones';
import { ID_TITULO_DESPERTAR } from './ids';
import { BotoneraDespertar, EditorAdjunto, HistorialDespertar, type Propuesta } from './PiezasDespertar';
import type { AccionesGrimorio, AccionesNoche, DespertarEnCurso, EstadoSala } from './useSala';

interface VentanaDespertarProps {
  estado: EstadoSala;
  /** Los despertares que el narrador tiene abiertos en la ventana, en orden. */
  abiertos: DespertarEnCurso[];
  /** El que se ve (id de asiento). */
  activo: string;
  /** Asientos con mensajes del jugador que el narrador aún no ha visto. */
  noLeidos: Set<string>;
  onActivar: (jugadorId: string) => void;
  onCerrar: (jugadorId: string) => void;
  /** Todos los personajes del guion (y por id, para pintar los mensajes). */
  personajes: PersonajeMostrado[];
  porId: Map<string, PersonajeMostrado>;
  /** Envía una copia del grimorio (ver AccionesGrimorio). */
  enviarGrimorio: AccionesGrimorio['enviar'];
  /** Mandar al despertar y el despertar guiado revisado (ver AccionesNoche). */
  noche: Pick<AccionesNoche, 'enviar' | 'resolverHabilidad'>;
  onError: (mensaje: string) => void;
  onEnviado: (texto: string) => void;
  /** Visitantes que ven el grimorio: solo leen lo que se dicen (no mandan nada). */
  soloLectura?: boolean;
  /** Escondida mientras se elige a alguien en la plaza (vuelve igual que estaba). */
  oculta?: boolean;
  /** Los despertares guiados que hay que revisar, por asiento (ver Revision). */
  revisiones?: Map<string, Revision>;
}

/** Un despertar guiado para revisar: de qué personaje, por qué y lo que se propone mandar. */
export interface Revision {
  personajeId: string;
  /** Su nombre, en su idioma. */
  nombre: { texto: string; lang: string };
  /** Lo que avisa el servidor, en frases (con los asientos: ver Frase). */
  avisos: Frase[];
  propuestas: Propuesta[];
}

const idPestana = (jugadorId: string) => `sala-despertar-pestana-${jugadorId}`;
const ID_PANEL = 'sala-despertar-panel';

/**
 * Los despertares que el narrador tiene abiertos: uno por asiento, varios a la
 * vez (una pestaña cada uno). En cada uno, las fichas y tarjetas que puede
 * mandar y lo que se han dicho. «Cerrar» quita la ventana de ese despertar (en
 * este navegador): el despertar sigue y se vuelve a abrir con la luna de la ficha.
 *
 * No es modal: el narrador sigue mirando el grimorio (y puede minimizarla).
 *
 * Un visitante que ve el grimorio la abre igual, pero solo para leer: sin fichas
 * ni tarjetas que mandar.
 *
 * «Despertar a más jugadores»: lo que se mande desde un despertar llega también a
 * los elegidos (a cada uno en el suyo, despertándolo si aún no lo está).
 */
const VentanaDespertar = ({
  estado,
  abiertos,
  activo,
  noLeidos,
  onActivar,
  onCerrar,
  personajes,
  porId,
  enviarGrimorio,
  noche,
  onError,
  onEnviado,
  soloLectura = false,
  oculta = false,
  revisiones,
}: VentanaDespertarProps) => {
  const [minimizada, setMinimizada] = useState(false);
  const actual = abiertos.find((d) => d.jugador === activo) ?? abiertos[0];
  const nombre = nombreDeAsiento(estado, actual.jugador);
  // El Espía y la Viuda (su ficha o quien es de verdad) ven el grimorio: se les envía desde aquí
  const [enviandoGrimorio, setEnviandoGrimorio] = useState(false);
  const jugador = estado.plaza.find((a) => a.id === actual.jugador);
  const veGrimorio =
    !soloLectura &&
    !!jugador?.participanteId &&
    estado.acciones.includes('grimorio:enviar') &&
    (PERSONAJES_GRIMORIO.includes(jugador.personaje ?? '') || PERSONAJES_GRIMORIO.includes(identidadDe(jugador).personaje ?? ''));
  const conPestanas = abiertos.length > 1;
  const revision = revisiones?.get(actual.jugador);

  // A quién más se despierta con cada despertar (por su asiento); al revisar un guiado, a nadie
  const [juntos, setJuntos] = useState<Record<string, string[]>>({});
  const [eligiendoJuntos, setEligiendoJuntos] = useState(false);
  const conjunto = revision || soloLectura ? [] : (juntos[actual.jugador] ?? []).filter((id) => estado.plaza.some((a) => a.id === id));
  // Al dejar de elegir o al quitar a los demás, el foco vuelve a «Despertar a más jugadores»
  const masRef = useRef<HTMLButtonElement>(null);
  const focoMasRef = useRef(false);
  useEffect(() => {
    if (eligiendoJuntos || !focoMasRef.current) return;
    focoMasRef.current = false;
    masRef.current?.focus();
  });
  const cambiarJuntos = (ids: string[]) => {
    setJuntos((j) => ({ ...j, [actual.jugador]: ids }));
    setEligiendoJuntos(false);
    focoMasRef.current = true;
    onEnviado(ids.length ? `Lo que mandes llegará también a ${enumerar(ids.map((id) => nombreDeAsiento(estado, id)))}.` : `Solo a ${nombre}.`);
  };

  // Pestañas: flechas para moverse entre ellas (y activarlas), Inicio y Fin.
  const alTeclear = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const total = abiertos.length;
    const destinos: Record<string, number> = {
      ArrowRight: (i + 1) % total,
      ArrowLeft: (i - 1 + total) % total,
      Home: 0,
      End: total - 1,
    };
    const destino = destinos[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    const id = abiertos[destino].jugador;
    onActivar(id);
    document.getElementById(idPestana(id))?.focus();
  };

  const boton = `${botonSecundario} flex items-center gap-1 px-2 py-1 text-xs`;
  return (
    <section
      hidden={oculta}
      aria-labelledby={ID_TITULO_DESPERTAR}
      className={`fixed left-1/2 top-16 z-40 flex w-[min(94vw,64rem)] -translate-x-1/2 flex-col gap-3 sala-cofre backdrop-blur ${
        minimizada ? 'p-2' : 'max-h-[85vh] overflow-y-auto p-4'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2
          id={ID_TITULO_DESPERTAR}
          tabIndex={-1}
          className="min-w-0 flex-1 font-display text-xl text-gold-bright focus:outline-none"
        >
          {soloLectura ? 'Despertar de ' : 'Despierta a '}
          <strong className="font-normal text-on-surface-bright">
            <NombresAsiento estado={estado} ids={[actual.jugador, ...conjunto]} />
          </strong>
        </h2>
        <button type="button" onClick={() => setMinimizada((m) => !m)} className={boton}>
          {minimizada ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
          {minimizada ? 'Ampliar' : 'Minimizar'}
        </button>
        <button type="button" onClick={() => onCerrar(actual.jugador)} className={boton}>
          <X size={14} />
          Cerrar
        </button>
      </div>

      {conPestanas && (
        <div role="tablist" aria-label="Despertares abiertos" className="flex flex-wrap gap-1 border-b border-outline-ghost">
          {abiertos.map((d, i) => {
            const elegida = d.jugador === actual.jugador;
            return (
              <button
                key={d.jugador}
                id={idPestana(d.jugador)}
                type="button"
                role="tab"
                aria-selected={elegida}
                aria-controls={ID_PANEL}
                tabIndex={elegida ? 0 : -1}
                onClick={() => onActivar(d.jugador)}
                onKeyDown={(e) => alTeclear(e, i)}
                className={`-mb-px flex items-center gap-1 rounded-t border border-b-0 px-3 py-1 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main ${
                  elegida ? 'border-gold/60 bg-theme-container text-gold-bright' : 'border-outline-ghost text-on-surface-muted hover:text-on-surface-bright'
                }`}
              >
                <NombreAsiento estado={estado} jugadorId={d.jugador} />
                {noLeidos.has(d.jugador) && (
                  <>
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-gold-bright" />
                    <span className="sr-only">, mensajes nuevos</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}

      {!minimizada && (
        <div
          id={ID_PANEL}
          role={conPestanas ? 'tabpanel' : undefined}
          aria-labelledby={conPestanas ? idPestana(actual.jugador) : undefined}
          className="flex flex-col gap-3"
        >
          {revision && !soloLectura && (
            <div className="flex flex-col gap-1 rounded border border-blood/50 bg-blood-deep/20 px-3 py-2">
              <h3 className="font-ui text-sm font-semibold text-theme-main">
                Revisa el despertar de <span lang={revision.nombre.lang}>{revision.nombre.texto}</span>
              </h3>
              {revision.avisos.length > 0 && (
                <ul className="list-disc pl-5 text-sm text-on-surface-bright">
                  {revision.avisos.map((a, i) => (
                    <li key={i}>
                      <FraseVista frase={a} />
                    </li>
                  ))}
                </ul>
              )}
              {revision.propuestas.length === 0 && (
                <p className="text-sm text-on-surface-muted">Elige abajo qué mandarle.</p>
              )}
            </div>
          )}
          {!soloLectura && !revision && !eligiendoJuntos && (
            <div className="flex flex-wrap gap-2">
              <button ref={masRef} type="button" onClick={() => setEligiendoJuntos(true)} className={boton}>
                <UserPlus size={14} />
                Despertar a más jugadores
              </button>
              {conjunto.length > 0 && (
                <button type="button" onClick={() => cambiarJuntos([])} className={boton}>
                  Solo a <NombreAsiento estado={estado} jugadorId={actual.jugador} />
                </button>
              )}
            </div>
          )}
          {/* key: al cambiar de despertar, lo que se estaba eligiendo no pasa al otro */}
          {!soloLectura && eligiendoJuntos && (
            <EditorAdjunto
              key={actual.jugador}
              pendiente={{ base: {}, titulo: 'Despertar también a', adjunto: { jugadores: true }, iniciales: { jugadores: conjunto } }}
              asientos={asientosElegibles(estado)}
              excluidos={[actual.jugador]}
              personajes={personajes}
              textos={{ enviar: 'Aceptar', cartas: 'También despiertan' }}
              onEnviar={async (envio) => {
                cambiarJuntos(envio.jugadores ?? []);
                return { ok: true };
              }}
              onCancelar={() => {
                setEligiendoJuntos(false);
                focoMasRef.current = true;
              }}
            />
          )}
          {!soloLectura && !eligiendoJuntos && (
            <BotoneraDespertar
              key={`${actual.jugador}-${revision?.personajeId ?? ''}`}
              conjunto={conjunto}
              revision={revision ? { personajeId: revision.personajeId, propuestas: revision.propuestas } : undefined}
              estado={estado}
              jugadorId={actual.jugador}
              personajes={personajes}
              conTarjetas
              tituloFichas="Fichas"
              noche={noche}
              onError={onError}
              onEnviado={onEnviado}
            />
          )}
          {veGrimorio && (
            <div className="flex flex-wrap items-center gap-3 rounded border border-gold/30 bg-theme-container/40 px-3 py-2">
              <p className="min-w-0 flex-1 text-sm text-on-surface-muted">Ve el grimorio: envíale una copia, que puedes cambiar antes.</p>
              <button type="button" onClick={() => setEnviandoGrimorio(true)} className={`${botonPrincipal} px-3 py-1.5 text-xs`}>
                <BookOpen size={14} />
                Enviar grimorio
              </button>
            </div>
          )}
          {enviandoGrimorio && (
            <EnviarGrimorio
              estado={estado}
              destino={actual.jugador}
              enviar={enviarGrimorio}
              onEnviado={onEnviado}
              onCerrar={() => setEnviandoGrimorio(false)}
            />
          )}
          <h3 id="sala-despertar-mensajes" className="font-ui text-sm font-semibold text-theme-main">
            Mensajes
          </h3>
          <HistorialDespertar
            mensajes={actual.mensajes}
            estado={estado}
            personajes={porId}
            tituloId="sala-despertar-mensajes"
          />
        </div>
      )}
    </section>
  );
};

export default VentanaDespertar;
