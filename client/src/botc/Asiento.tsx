import PulpitoNovato from './PulpitoNovato';
import { Link, MicOff, VolumeX } from 'lucide-react';
import { IconoConversar } from './IconosJuego';
import type { VideoTrack } from 'livekit-client';
import BotonesContacto, { BotonesEnCuadro, JuntoAlTexto, type ContactoParticipante } from './BotonesContacto';
import VideoPista from './VideoPista';
import CuadroAvatar from './CuadroAvatar';
import { botonPrincipal } from './estilos';
import { idNombreAsiento } from './ids';
import { imagenSilla, useMarcas } from './marcas';
import { useDeSerie } from './skins/deSerie';
import { useImagenesSkin } from './skins/variables';
import { urlDelServidor } from '../utils/api';
import type { ReactNode } from 'react';
import type { Texto } from './guiones';
import type { Participante } from './useSala';

interface AsientoProps {
  id: string;
  /** Su número en la plaza (1 es el de las 12). */
  numero: number;
  /** Quien está sentado, o null si está libre. */
  ocupante: Participante | null;
  esYo: boolean;
  /** Mostrar «Sentarse» (libre y quien mira puede sentarse). */
  puedeSentarse: boolean;
  onSentarse: () => void;
  /** Asa para mover al jugador (narradores, editando asientos). */
  asa?: ReactNode;
  /** Destino provisional de un movimiento: se resalta. */
  destino?: boolean;
  /**
   * El nombre va debajo del cuadro (asientos de la mitad inferior de la plaza,
   * donde la ficha queda encima, hacia el centro); si no, encima.
   */
  nombreAbajo?: boolean;
  /** Dónde está en la plaza, en radianes desde las 12 en el sentido del reloj: la silla vacía mira al centro. */
  angulo?: number;
  /** Escribir y conversar con quien se sienta (lo que se pueda). */
  contacto?: ContactoParticipante;
  /** El narrador, de noche: despertar a quien ocupa el asiento, o a su ficha si está libre (el ojo, con llamar y escribir). */
  despertar?: { abierto: boolean; onAbrir: () => void };
  /** Su cámara, si la tiene encendida en la plaza (la propia, en espejo). */
  video?: VideoTrack | null;
  espejo?: boolean;
  /** Está hablando (un aro en el cuadro que sigue su voz). */
  hablando?: boolean;
  /**
   * Está en una conversación privada (fuera de la plaza): con quién, para el lector
   * («con Ana y Luis», ver conQuienConversa); vacío si está solo en ella.
   */
  enConversacion?: string;
  /** Tiene el micrófono cerrado (un micro tachado a la izquierda del nombre). */
  silenciado?: boolean;
  /** Quien mira le sigue (visitantes y narradores): un enlace delante del nombre. */
  siguiendo?: boolean;
  /** Su mano levantada (ManoLevantada), que sale del cuadro. Solo visual. */
  mano?: ReactNode;
  /**
   * Lo que lleva su ficha y ve quien mira (el personaje, si lo ve; la calavera;
   * el sudario). Se ve en la ficha; aquí es para el lector, en el nombre del asiento.
   */
  ficha?: {
    personaje: Texto | null;
    marcado: boolean;
    muerto: boolean;
    votoGastado?: boolean;
    muertePendiente?: boolean;
    recordatorios?: string[];
    /** En un señalamiento: a quién señala y quién la señala. */
    senal?: string | null;
  };
}

/**
 * Las sillas vacías, una por dirección, mirando al centro de la plaza: las de
 * botc.app (copias locales en public/sillas) o las propias (public/sillas/<estilo>,
 * con los mismos nombres; ver marcas.ts). Las de la derecha son las de la
 * izquierda en espejo.
 */
const SILLAS: { imagen: string; espejo: boolean }[] = [
  { imagen: 'arriba', espejo: false },
  { imagen: 'arriba-izquierda', espejo: true }, // arriba a la derecha
  { imagen: 'izquierda', espejo: true }, // derecha
  { imagen: 'abajo-izquierda', espejo: true }, // abajo a la derecha
  { imagen: 'abajo', espejo: false },
  { imagen: 'abajo-izquierda', espejo: false },
  { imagen: 'izquierda', espejo: false },
  { imagen: 'arriba-izquierda', espejo: false },
];

/** La silla de un asiento según su ángulo: ocho sectores de 45°, el primero centrado en las 12. */
function sillaVacia(angulo: number) {
  const sector = ((Math.round(angulo / (Math.PI / 4)) % 8) + 8) % 8;
  return SILLAS[sector];
}

/**
 * Un asiento de la plaza. Libre: «Asiento N» con una silla vacía. Ocupado: el
 * avatar y el nombre de quien se sienta. El nombre va por fuera del círculo, para
 * no chocar con la ficha, que va hacia el centro: encima del cuadro, o debajo en
 * los asientos de la mitad inferior.
 *
 * Libre, el botón «Sentarse» aparece al pasar el ratón o al llegarle el foco
 * con el teclado; en pantallas táctiles, sin ratón, se ve siempre. Para el
 * lector está siempre en su sitio, justo después del nombre del asiento.
 * Levantarse está en el menú del usuario.
 *
 * Editando asientos, los ocupados llevan un asa para mover al jugador; el
 * destino provisional del movimiento se resalta.
 */
const Asiento = ({
  id,
  numero,
  ocupante,
  esYo,
  puedeSentarse,
  onSentarse,
  asa,
  destino = false,
  nombreAbajo = false,
  angulo = 0,
  contacto,
  despertar,
  video,
  espejo = false,
  hablando = false,
  enConversacion,
  silenciado = false,
  siguiendo = false,
  ficha,
  mano,
}: AsientoProps) => {
  const sentarse = !ocupante && puedeSentarse;
  // La ficha, para el lector: «1, Paco, Lavandera, marca, muerte, recordatorios: …» (lo visual ya está en la ficha)
  const conRecordatorios = !!ficha?.recordatorios?.length;
  const fichaParaLector = ficha && (ficha.personaje || ficha.marcado || ficha.muerto || ficha.muertePendiente || conRecordatorios || ficha.senal) && (
    <span className="sr-only">
      {ficha.personaje && (
        <>
          , <span lang={ficha.personaje.lang}>{ficha.personaje.texto}</span>
        </>
      )}
      {ficha.marcado && ', marca'}
      {ficha.muerto && (ficha.votoGastado ? ', muerte, sin voto' : ', muerte, con voto')}
      {ficha.muertePendiente && ', muerte por anunciar'}
      {conRecordatorios && `, recordatorios: ${ficha.recordatorios!.join(', ')}`}
      {ficha.senal && `, ${ficha.senal}`}
    </span>
  );
  const silla = sillaVacia(angulo);
  // La silla que ha elegido cada uno (Preferencias > Interfaz): la clásica o una propia
  const estiloSilla = useMarcas().silla;
  // La silla propia de la skin, por ángulos (los que falten, de la elegida)
  const sillasSkin = useImagenesSkin().sillas;
  // La silla de comedor es la de la skin de serie: al llegar, se pinta
  useDeSerie();

  return (
    <div
      className={`group relative rounded ${
        destino ? 'sala-siguiendo' : ''
      }`}
    >
      {asa}
      {enConversacion !== undefined && (
        // Conversando en privado: su cámara y su voz no llegan a la plaza
        <span className="absolute left-1 top-1 z-[5] rounded-full border border-gold/40 bg-background/85 p-1 text-gold-bright">
          <IconoConversar size={14} />
        </span>
      )}
      <CuadroAvatar
        pieFuera={nombreAbajo ? 'abajo' : 'arriba'}
        // Hablando: el aro de la voz (no mientras se mueve a alguien aquí, que lleva su aro)
        idVoz={ocupante?.id}
        hablando={hablando && !destino}
        // Muerto: su avatar o su cámara, en gris (lo dice su ficha)
        apagado={!!ocupante && !!ficha?.muerto}
        // Conversando en privado: su avatar o su cámara, y su nombre, más oscuros
        atenuado={!!ocupante && enConversacion !== undefined}
        imagen={ocupante?.avatar}
        contenido={
          ocupante ? (
            video ? <VideoPista pista={video} espejo={espejo} /> : undefined
          ) : (
            // La silla vacía no se lee: lo dice el pie («Asiento 3, libre»)
            <img
              src={(sillasSkin[silla.imagen] ? urlDelServidor(sillasSkin[silla.imagen]) : imagenSilla(estiloSilla, silla.imagen)) || undefined}
              alt=""
              className={`h-full w-full object-cover ${silla.espejo ? '-scale-x-100' : ''}`}
            />
          )
        }
        pie={
          // Los botones van pegados al nombre, sin quitarle ancho (ver JuntoAlTexto)
          <p className={`${nombreAbajo ? 'mt-1' : 'mb-1'} text-center text-sm break-words [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]`}>
            {/* Lo que se lee al llevar el foco al nombre (sentarse, levantarse): sin los botones */}
            <span id={idNombreAsiento(id)} tabIndex={-1} className={`focus:outline-none ${ocupante && enConversacion !== undefined ? 'opacity-55' : ''}`}>
              {ocupante ? (
                <>
                  {/* Solo el número: «3, Ana» (la lista ya dice que son asientos) */}
                  <span className="sr-only">{numero}, </span>
                  {siguiendo && (
                    <>
                      <Link size={13} className="mr-1 inline-block align-[-2px] text-theme-main" />
                      <span className="sr-only">siguiendo, </span>
                    </>
                  )}
                  {silenciado && (
                    <>
                      <MicOff size={13} className="mr-1 inline-block align-[-2px] text-blood-pale" />
                      <span className="sr-only">silenciado, </span>
                    </>
                  )}
                  {/* Tu nombre, en latón: así te encuentras en la plaza (el lector oye «(tú)») */}
                  <span className={!ocupante.conectado ? 'text-on-surface-muted' : esYo ? 'font-semibold text-gold-bright' : 'font-semibold'}>
                    {ocupante.nombre}
                  </span>
                  {esYo && <span className="sr-only"> (tú)</span>}
                  {ocupante.persona.tipo === 'usuario' && ocupante.persona.novato && <PulpitoNovato />}
                  {ocupante.sinSonido && (
                    // Ha quitado el sonido: no oye a la plaza
                    <>
                      <VolumeX size={13} className="ml-1 inline-block align-[-2px] text-blood-pale" />
                      <span className="sr-only"> (sin sonido)</span>
                    </>
                  )}
                  {!ocupante.conectado && (
                    // Sin paréntesis a la vista: debajo, en pequeño (el lector oye «(desconectado)»)
                    <span className="block text-xs italic text-on-surface-muted">
                      <span className="sr-only"> (</span>desconectado<span className="sr-only">)</span>
                    </span>
                  )}
                  {fichaParaLector}
                  {enConversacion !== undefined && (
                    <span className="sr-only"> (en una conversación privada{enConversacion && ` ${enConversacion}`})</span>
                  )}
                </>
              ) : (
                <>
                  Asiento {numero}
                  {/* La silla vacía no se lee: se dice aquí */}
                  <span className="sr-only">, libre</span>
                  {fichaParaLector}
                </>
              )}
            </span>
            {/* Vigilar su mano (para el lector), junto al nombre; mensaje y conversación, en el cuadro */}
            {ocupante && contacto?.vigilar && (
              <JuntoAlTexto>
                <BotonesContacto nombre={ocupante.nombre} {...contacto} />
              </JuntoAlTexto>
            )}
          </p>
        }
      />
      {/* La mano levantada, saliendo del cuadro (la caja tiene su tamaño y su sitio); por encima de las fichas */}
      {mano && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[25] aspect-square">
          {mano}
        </div>
      )}
      {/* Llamar y escribir, en grande dentro del cuadro (después del nombre para el lector) */}
      {/* El asiento libre cuenta como un jugador más: su ficha también se despierta */}
      {((ocupante && contacto) || despertar) && (
        <BotonesEnCuadro
          nombre={ocupante?.nombre ?? `Asiento ${numero}`}
          onMensaje={ocupante ? contacto?.onMensaje : undefined}
          conversar={ocupante ? contacto?.conversar : undefined}
          despertar={despertar}
        />
      )}
      {sentarse && (
        // Encima del cuadro, centrado; solo el botón recibe el ratón
        <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-center justify-center">
          <button
            type="button"
            onClick={onSentarse}
            className={`${botonPrincipal} pointer-events-auto px-2.5 py-1 text-[0.65rem] tracking-wider opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 motion-reduce:transition-none [@media(hover:none)]:opacity-100`}
          >
            Sentarse
            <span className="sr-only"> en el asiento {numero}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default Asiento;
