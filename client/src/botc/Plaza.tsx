import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { conQuienConversa } from './conversacionDe';
import type { Seguimiento } from './seguimiento';
import Agujas from './Agujas';
import AnuncioGanador from './AnuncioGanador';
import AvisoGong from './AvisoGong';
import { useAriaLive, type TipoAviso } from './avisosConfig';
import AsaLevantar from './AsaLevantar';
import AsaMover from './AsaMover';
import Asiento from './Asiento';
import NotaAsiento from './NotaAsiento';
import GrimorioRecibido from './GrimorioRecibido';
import { nombresDeAsientos } from './MiniGrimorio';
import { BookOpen } from 'lucide-react';
import { describirAsiento } from './nombresAsiento';
import CuentaAtras from './CuentaAtras';
import RelojSala, { ID_CANCELAR_RELOJ } from './RelojSala';
import Ondas, { type OndaPlaza } from './Ondas';
import type { ContactoParticipante } from './BotonesContacto';
import type { PistasParticipante } from './useVideollamada';
import { hacenFalta, votacionOculta } from './avisosSala';
import CuadroAvatar from './CuadroAvatar';
import FichaAsiento from './FichaAsiento';
import FichaRedonda from './FichaRedonda';
import HumoRevelacion, { type HumoRevelacionHandle } from './HumoRevelacion';
import { useMenosMovimiento } from './useMenosMovimiento';
import PersonajeEnFicha from './PersonajeEnFicha';
import RecordatoriosFicha from './RecordatoriosFicha';
import VelaVoto from './VelaVoto';
import { useMarcas } from './marcas';
import { ESCALA_RECORDATORIO } from './FichaRecordatorio';
import { describirRecordatorio, identidadDe, recordatoriosDeFicha, useFichas } from './fichas';
import IconoDespertar from './IconoDespertar';
import ManoLevantada from './ManoLevantada';
import PanelNominacion from './PanelNominacion';
import PanelDiaVirtual from './PanelDiaVirtual';
import type { OpcionMenu } from './MenuDesplegable';
import { ManosSenalamiento, PanelSenalamiento } from './Senalamiento';
import { resultadoSenalamiento, senalDeFicha, useSenalamientoCongelado } from './senales';
import { botonPrincipal, botonSecundario } from './estilos';
import { ID_AYUDA_MOVER, idFichaNominar, idLunaFicha, idNombreAsiento, ID_GANADOR, idRevelarFicha } from './ids';
import { nombreDeAsiento } from './despertar';
import { tamanoAvatarAuto, tamanoFichaAuto } from './tamanosAutomaticos';
import { TACTIL, useMedia } from './useMedia';
import { anguloAsiento } from './geometriaPlaza';
import { useMoverAsientos } from './useMoverAsientos';
import { useIntercambiarFichas } from './useIntercambiarFichas';
import { CAUSAS_FINAL } from './causasFinal';
import DialogoArtista from './DialogoArtista';
import DialogoIntercambio from './DialogoIntercambio';
import DialogoPatoso from './DialogoPatoso';
import DialogoRegistroEspia from './DialogoRegistroEspia';
import { useNominacion } from './useNominacion';
import type { AccionesDia, AccionesGrimorio, AccionesParticipantes, AccionesNarradorVirtual, AccionesPreparacion, AccionesReloj, AccionesRevelacion, AccionesSenalamiento, EstadoSala, Participante, Recordatorio, ResultadoAccion } from './useSala';

export interface TamanosPlaza {
  avatar: number;
  ficha: number;
}

export interface FocoAsiento {
  jugadorId: string;
  /** Cómo debe quedar: sentado (true) o levantado (false). */
  sentado: boolean;
}

/** Límites de asientos; el servidor tiene los mismos y es quien los hace cumplir. */
const ASIENTOS_MAX = 20;

interface PlazaProps {
  estado: EstadoSala;
  /** Mostrar en el centro los botones para añadir y eliminar asientos. */
  editando: boolean;
  /** Jugador con grimorio: puede cambiar las fichas en su grimorio. */
  grimorio: boolean;
  /** Tamaños elegidos a mano (Preferencias > Interfaz), en px. */
  manual: TamanosPlaza;
  /** Qué tamaños calcula la plaza sola, según su tamaño en pantalla y los asientos. */
  auto: { avatar: boolean; ficha: boolean };
  /** Los tamaños con los que se está pintando (para la vista previa de las preferencias). */
  onTamanos: (tamanos: TamanosPlaza) => void;
  /** Pide una acción a la sala (ver `useSala`). */
  /** Sentarse, los asientos y levantar a un jugador (ver AccionesParticipantes). */
  accionesParticipantes: AccionesParticipantes;
  /** Terminar y quitar el reloj del narrador (ver AccionesReloj). */
  reloj: Pick<AccionesReloj, 'terminar' | 'quitar'>;
  /** Revelar las fichas al acabar la partida (ver AccionesRevelacion). */
  revelacion: Pick<AccionesRevelacion, 'revelarFicha' | 'terminar'>;
  /** Las nominaciones, la calavera y la ejecución (ver AccionesDia). */
  dia: AccionesDia;
  /** El grimorio del narrador (ver AccionesGrimorio). */
  accionesGrimorio: AccionesGrimorio;
  /** Lo que se pide al narrador virtual de día: nominar, el turno, las declaraciones y terminar su reloj (ver AccionesNarradorVirtual). */
  narradorVirtual: Pick<AccionesNarradorVirtual, 'turno' | 'declarar' | 'terminarReloj'>;
  /** Con el Gardener: entrega los personajes repartidos (ver AccionesPreparacion). */
  entregarFichas: AccionesPreparacion['entregarFichas'];
  /** Señalar, Lil' Monsta y terminar el señalamiento (ver AccionesSenalamiento). */
  senalamientos: Pick<AccionesSenalamiento, 'senalar' | 'lilmonsta' | 'terminar'>;
  onError: (mensaje: string) => void;
  /** Avisos solo para el lector, con su tipo (p. ej. que otro te ha levantado del asiento). */
  onAnuncio: (tipo: TipoAviso, mensaje: string) => void;
  /**
   * Cambio de asiento que ha pedido uno mismo (sentarse aquí, o levantarse desde
   * el menú de usuario): cuando llega, el foco va al nombre del asiento y no se
   * avisa de nada.
   */
  focoAsientoRef: RefObject<FocoAsiento | null>;
  /** Dejar de editar los asientos. */
  onTerminar: () => void;
  /** Reloj del servidor menos el de aquí (ms), para la cuenta atrás. */
  desfaseReloj: number;
  /** Escribir y conversar con quien se sienta (lo que se pueda). */
  contacto?: (participante: Participante) => ContactoParticipante | undefined;
  /** Lo que se ve y se oye de cada uno en la plaza (cámaras, quién habla). */
  pistas: Map<string, PistasParticipante>;
  /** Susurros en curso: ondas de un asiento a otro. */
  ondas: OndaPlaza[];
  /** En la plaza, dentro del corro de fichas y por debajo de todo (la ciudad, CiudadPlaza). */
  ciudad?: ReactNode;
  /**
   * Narrador (y visitante que ve el grimorio): los asientos con despertar, los que
   * tienen mensajes sin ver y cómo abrir (o crear, de noche: solo el narrador) el
   * de un asiento. null para los demás.
   */
  /** `entendidos`: los asientos cuyo jugador ha contestado «Entendido» (la luna pasa a pulgar arriba). */
  despertares: { hilos: Set<string>; noLeidos: Set<string>; entendidos: Set<string>; onAbrir: (jugadorId: string) => void } | null;
  /**
   * Eligiendo a un jugador en la plaza para el despertar (ver elegirEnPlaza): las
   * fichas son botones para elegirlo (menos las ya elegidas) y el centro de la plaza
   * dice para qué y ofrece cancelar. null si no se está eligiendo.
   */
  eleccion?: {
    /** Lo que se pide («Elige 2 jugadores: pulsa su ficha.»). */
    texto: string;
    excluidos: string[];
    /** Los ya elegidos: marcados y, con `onQuitar`, se quitan al pulsarlos. */
    elegidos: string[];
    onElegir: (jugadorId: string) => void;
    onQuitar?: (jugadorId: string) => void;
    onCancelar: () => void;
  } | null;
  /**
   * Visitantes y narradores: a quién siguen (id) y cómo seguir o dejar de seguir
   * al jugador de una ficha. null si no pueden seguir a nadie.
   */
  seguimiento: Seguimiento | null;
}

/**
 * Dónde va el asiento `i` de `total`: en un círculo, el primero a las 12 y
 * siguiendo como las agujas del reloj, así que el último queda hacia las 11.
 * El centro del cuadro se separa del borde de la plaza medio cuadro (--sala-avatar).
 */
function posicion(i: number, total: number, retirado = false): CSSProperties {
  const angulo = anguloAsiento(i, total);
  const x = Math.sin(angulo).toFixed(4);
  const y = (-Math.cos(angulo)).toFixed(4);
  // Retirado: hacia fuera lo que encoge el cuadro, así su borde de fuera no se mueve
  const atras = retirado ? ` + ${(1 - ESCALA_RETIRO) / 2} * var(--sala-avatar, 10rem)` : '';
  const radio = `(50% - var(--sala-avatar, 10rem) / 2${atras})`;
  return { left: `calc(50% + ${x} * ${radio})`, top: `calc(50% + ${y} * ${radio})` };
}

/**
 * Quien conversa en privado se retira hacia el fondo: su cuadro y su ficha
 * encogen a esto (botc.css, sala-retiro) como si todo el asiento se alejara
 * desde el borde de fuera de su cuadro, así que también se van hacia fuera.
 */
const ESCALA_RETIRO = 0.72;

/**
 * Dónde va la ficha del asiento `i`: su centro, sobre la línea que va del centro
 * del cuadro al centro de la plaza, desplazado hacia dentro según
 * --sala-ficha-distancia (0 a 1): 0, centrada en el cuadro; 1, a (lado +
 * diámetro) / 2, justo fuera del cuadro en los asientos de arriba, abajo y los
 * lados.
 *
 * El desplazamiento es el mismo en todos los asientos, así que las fichas forman
 * un círculo perfecto, concéntrico con el de los asientos (en diagonal, al 100%,
 * pueden rozar la esquina del cuadro).
 */
function posicionFicha(i: number, total: number, retirado = false): CSSProperties {
  const angulo = anguloAsiento(i, total);
  const x = Math.sin(angulo).toFixed(4);
  const y = (-Math.cos(angulo)).toFixed(4);
  const t = 'var(--sala-ficha-distancia, 0.75)';
  const dentro = `${t} * (var(--sala-avatar, 10rem) + var(--sala-ficha, 4.5rem)) / 2`;
  // Retirado: se aleja con su asiento (ver ESCALA_RETIRO), desde el borde de fuera del cuadro
  const atras = retirado ? ` + ${1 - ESCALA_RETIRO} * (var(--sala-avatar, 10rem) / 2 + ${dentro})` : '';
  // Radio de las fichas: el de los asientos menos el desplazamiento hacia dentro.
  const radio = `(50% - var(--sala-avatar, 10rem) / 2 - ${dentro}${atras})`;
  return { left: `calc(50% + ${x} * ${radio})`, top: `calc(50% + ${y} * ${radio})` };
}

/** La vela de un muerto (si se ha elegido la vela: Preferencias > Interfaz): su ancho y su alto, en fichas. */
const ANCHO_VELA = 0.5;
const ALTO_VELA = (ANCHO_VELA * 64) / 60;
/**
 * La zona de la llama: lo que hay en el dibujo de la vela por encima de la cera
 * (VelaVoto: la cera empieza a 20 de 64 desde arriba de la llama), en fichas. Puede
 * meterse en lo que tenga encima sin taparle nada.
 */
const LLAMA_VELA = (ALTO_VELA * 20) / 64;

/**
 * Cuánto se acerca (en fichas) lo que la llama tiene enfrente, a lo largo del radio:
 * la llama apunta arriba, así que solo cuenta la parte vertical del radio (toda en
 * los asientos de las 12 y de las 6, nada en los de los lados).
 */
const acercarALaLlama = (angulo: number) => LLAMA_VELA * Math.abs(Math.cos(angulo));

/**
 * Dónde va la vela del muerto del asiento `i`: su centro, en el mismo radio que el
 * cuadro y la ficha, justo después de la ficha hacia la plaza (el centro). En el
 * semicírculo de arriba la ficha le queda encima: se acerca a ella hasta meter la
 * zona de la llama.
 */
function posicionVela(i: number, total: number): CSSProperties {
  const angulo = anguloAsiento(i, total);
  const x = Math.sin(angulo).toFixed(4);
  const y = (-Math.cos(angulo)).toFixed(4);
  const t = 'var(--sala-ficha-distancia, 0.75)';
  const ficha = 'var(--sala-ficha, 4.5rem)';
  const arriba = Math.cos(angulo) > 0;
  const separacion = (1 + ALTO_VELA) / 2 - (arriba ? acercarALaLlama(angulo) : 0);
  const radio = `(50% - var(--sala-avatar, 10rem) / 2 - ${t} * (var(--sala-avatar, 10rem) + ${ficha}) / 2 - ${ficha} * ${separacion.toFixed(4)})`;
  return { left: `calc(50% + ${x} * ${radio})`, top: `calc(50% + ${y} * ${radio})` };
}

/**
 * Dónde empiezan los recordatorios de la ficha `i`: junto a ella, hacia el
 * centro de la plaza (medio diámetro de la ficha y medio de un recordatorio más
 * adentro; con la vela del muerto, además lo que ocupa la vela), y hacia dónde
 * se apilan (el centro). Con la vela, se acercan lo mismo que ella a la ficha: en
 * el semicírculo de arriba porque la vela se ha acercado a la ficha; en el de
 * abajo, porque es a ellos a quienes apunta la llama.
 */
function posicionRecordatorios(i: number, total: number, conVela: boolean): { style: CSSProperties; hacia: { x: number; y: number } } {
  const angulo = anguloAsiento(i, total);
  const x = Math.sin(angulo);
  const y = -Math.cos(angulo);
  const t = 'var(--sala-ficha-distancia, 0.75)';
  const ficha = 'var(--sala-ficha, 4.5rem)';
  const vela = conVela ? ` - ${ficha} * ${(ALTO_VELA - acercarALaLlama(angulo)).toFixed(4)} - 2px` : '';
  const radio = `(50% - var(--sala-avatar, 10rem) / 2 - ${t} * (var(--sala-avatar, 10rem) + ${ficha}) / 2 - ${ficha} * ${(1 + ESCALA_RECORDATORIO) / 2} - 2px${vela})`;
  return {
    style: { left: `calc(50% + ${x.toFixed(4)} * ${radio})`, top: `calc(50% + ${y.toFixed(4)} * ${radio})` },
    hacia: { x: -x, y: -y },
  };
}

const textoAsientos = (n: number) => (n === 1 ? '1 asiento' : `${n} asientos`);

/**
 * La plaza: los asientos de la partida en círculo, del tamaño de avatar que cada
 * uno ha elegido. En modo edición (solo narradores), en el centro, los botones
 * para añadir un asiento al final del círculo, eliminar el último o mezclar a
 * quienes están sentados.
 *
 * Cada asiento (ver Asiento) es libre u ocupado, con su botón para sentarse.
 * Editando, los ocupados llevan un asa para mover al jugador a otro asiento
 * (ver useMoverAsientos). Hacia el centro, la ficha redonda de cada jugador:
 * todos ven la de cada jugador (ver FichaJugador). Para el lector, los asientos son una lista ordenada.
 * Al añadir o quitar asientos se anuncia cuántos quedan: el foco sigue en el botón.
 */
const Plaza = ({
  estado,
  editando,
  grimorio,
  manual,
  auto,
  onTamanos,
  accionesParticipantes,
  reloj,
  revelacion: accionesRevelacion,
  dia,
  accionesGrimorio,
  narradorVirtual,
  entregarFichas: entregarFichasDeLaBolsa,
  senalamientos,
  onError,
  onAnuncio,
  focoAsientoRef,
  onTerminar,
  desfaseReloj,
  contacto,
  pistas,
  ondas,
  ciudad,
  despertares,
  seguimiento,
  eleccion = null,
}: PlazaProps) => {
  const anadirRef = useRef<HTMLButtonElement>(null);
  const [pidiendo, setPidiendo] = useState(false);
  const { plaza, participantes, yo, acciones } = estado;
  const total = plaza.length;
  const puedeSentarse = acciones.includes('sala:sentarse');
  // El narrador usa las fichas (matar, revivir…) si el servidor se lo permite; un
  // jugador con grimorio, para cambiarlas en el suyo; si no, solo se ven. Revelando el
  // grimorio, el jugador con grimorio ve las del narrador (lo de verdad), no lo que anotó.
  const modoFichas = acciones.includes('grimorio:vida') ? 'narrador' : grimorio && !estado.revelacion ? 'grimorio' : 'ver';
  const plazaRef = useRef<HTMLDivElement>(null);

  // El señalamiento (si lo veo): si me toca señalar, las fichas que se pueden señalar son
  // botones para señalarlas (o dejar de hacerlo, la que ya señalo); al congelarse, ya no.
  const senalamiento = estado.senalamiento;
  const senalCongelada = useSenalamientoCongelado(senalamiento, desfaseReloj);
  const miAsiento = plaza.find((a) => a.participanteId === yo)?.id ?? null;
  // Con narrador virtual: lo que un jugador hace desde la ficha de otro (nominarlo, dispararle)
  const actuarSobre = (hacer: () => Promise<ResultadoAccion>) => async () => {
    const r = await hacer();
    if (!r.ok) onError(r.error);
    // false: el menú se cierra y el foco vuelve a la ficha
    return false;
  };
  // Desde la suya: preguntar como Artista (de día, una vez) y, al morir, declararse Patoso
  const [dialogoVirtual, setDialogoVirtual] = useState<'artista' | 'patoso' | null>(null);
  const puedeArtista = acciones.includes('declarar:artista');
  const puedePatoso = acciones.includes('declarar:patoso');
  // El Patoso de verdad (lo dice su ficha) tiene que elegir: se le abre solo, sin poder cancelar
  const soyPatoso = !!miAsiento && plaza.find((a) => a.id === miAsiento)?.personaje === 'klutz';
  useEffect(() => {
    if (puedePatoso && soyPatoso) setDialogoVirtual('patoso');
  }, [puedePatoso, soyPatoso]);
  // Se acaba su momento (o el día): la ventana se cierra
  if ((dialogoVirtual === 'patoso' && !puedePatoso) || (dialogoVirtual === 'artista' && !puedeArtista && estado.narradorVirtual?.etapa === 'noche')) {
    setDialogoVirtual(null);
  }
  // Nominar a cualquiera, también a uno mismo
  const nominarVirtual = (jugadorId: string, etiqueta: string): OpcionMenu[] =>
    acciones.includes('narradorVirtual:nominar')
      ? [{ id: 'narradorVirtual:nominar', etiqueta, elegir: actuarSobre(() => narradorVirtual.turno('nominar', jugadorId)) }]
      : [];
  const opcionesJugador = (jugadorId: string): OpcionMenu[] =>
    jugadorId === miAsiento
      ? [
          ...nominarVirtual(jugadorId, 'Nominarte'),
          ...(puedeArtista
            ? [{ id: 'declarar:artista', etiqueta: 'Preguntar como Artista', abreDialogo: true, elegir: () => setDialogoVirtual('artista') }]
            : []),
          ...(puedePatoso ? [{ id: 'declarar:patoso', etiqueta: 'Declararte Patoso', abreDialogo: true, elegir: () => setDialogoVirtual('patoso') }] : []),
        ]
      : [
          ...nominarVirtual(jugadorId, 'Nominar'),
          ...(acciones.includes('declarar:exterminar')
            ? [{ id: 'declarar:exterminar', etiqueta: 'Exterminar jugador', elegir: actuarSobre(() => narradorVirtual.declarar('exterminar', { jugadorId })) }]
            : []),
        ];
  const listos = new Set(estado.narradorVirtual?.etapa === 'nominaciones' ? estado.narradorVirtual.listos : []);
  const senalo =
    !!senalamiento && !senalCongelada && !!miAsiento && senalamiento.senaladores.includes(miAsiento) && acciones.includes('senalamiento:senalar');
  const miSenal = senalamiento && miAsiento ? (senalamiento.senales[miAsiento] ?? null) : null;
  const senalar = async (jugadorId: string) => {
    const hasta = miSenal === jugadorId ? null : jugadorId;
    const r = await senalamientos.senalar(hasta);
    if (!r.ok) return onError(r.error);
    onAnuncio('senalamientos', hasta ? `Señalas al ${nombreDeAsiento(estado, hasta).replace(/^A/, 'a')}.` : 'Ya no señalas a nadie.');
  };
  const eligiendoSenal = (jugadorId: string) =>
    senalo && senalamiento!.objetivos.includes(jugadorId)
      ? {
          papel: 'candidata' as const,
          onPulsar: () => void senalar(jugadorId),
          accion: miSenal === jugadorId ? 'Dejar de señalar' : 'Señalar',
        }
      : undefined;
  // El narrador lo termina: el botón desaparece, el foco va a la lista de asientos
  const terminarSenalamiento = async () => {
    const r = await senalamientos.terminar();
    if (!r.ok) return onError(r.error);
    onAnuncio('senalamientos', 'Señalamiento terminado.');
    window.setTimeout(() => document.getElementById('sala-asientos')?.focus(), 0);
  };
  // Al lector: cuando empieza (si me toca, qué hacer, y el foco a la primera ficha que puedo
  // señalar, salvo que esté escribiendo), cuando se congela (el resultado) y si se quita
  // antes de congelarse. Lo que señala cada uno no se dice uno a uno (sería una ráfaga):
  // lo dice el nombre de cada ficha. Al entrar en la sala con uno en marcha, no se dice nada.
  const senalAnteriorRef = useRef<{ id: string; congelado: boolean } | null | undefined>(undefined);
  useEffect(() => {
    const antes = senalAnteriorRef.current;
    const s = senalamiento;
    senalAnteriorRef.current = s ? { id: s.id, congelado: senalCongelada } : null;
    if (antes === undefined) return;
    if (s && antes?.id !== s.id) {
      const que = s.tipo === 'lilmonsta' ? "Lil' Monsta: los esbirros eligen quién lo cuida" : s.mensaje ? `Señalamiento: ${s.mensaje}` : 'Señalamiento';
      const segundos = s.fin !== null ? Math.round((s.fin - s.inicio) / 1000) : null;
      const plazo = segundos !== null ? `, tienes ${segundos} segundos` : '';
      onAnuncio('senalamientos', senalo ? `${que}. Te toca señalar: pulsa la ficha que señalas${plazo}.` : `${que}.`);
      const primera = senalo ? plaza.find((a) => s.objetivos.includes(a.id)) : undefined;
      const activo = document.activeElement as HTMLElement | null;
      const escribiendo = !!activo && (activo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(activo.tagName));
      if (primera && !escribiendo) window.setTimeout(() => document.getElementById(idFichaNominar(primera.id))?.focus(), 0);
    } else if (s && antes?.id === s.id && !antes.congelado && senalCongelada) {
      onAnuncio('senalamientos', `Señalamiento terminado. ${resultadoSenalamiento(estado, s)}`);
      // Las fichas dejan de ser botones para señalar: si el foco estaba en una, va al nombre de su asiento
      window.setTimeout(() => {
        if (document.activeElement && document.activeElement !== document.body) return;
        const donde = miSenal ?? miAsiento;
        document.getElementById(donde ? idNombreAsiento(donde) : 'sala-asientos')?.focus();
      }, 0);
    } else if (!s && antes && !antes.congelado && !acciones.includes('senalamiento:empezar')) {
      onAnuncio('senalamientos', 'El narrador ha terminado el señalamiento.');
    }
    // Solo al empezar, congelarse o quitarse
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [senalamiento?.id, senalCongelada]);

  // El narrador despierta (de noche) al jugador de una ficha, o a la ficha si el
  // asiento está libre (cuenta como un jugador más), o abre su despertar si ya lo tiene.
  const despertarDe = (jugadorId: string) => {
    if (modoFichas !== 'narrador' || editando || !despertares) return undefined;
    const abierto = despertares.hilos.has(jugadorId);
    if (!abierto && !acciones.includes('noche:despertar')) return undefined;
    return { abierto, onAbrir: () => despertares.onAbrir(jugadorId) };
  };
  const ariaLiveAsientos = useAriaLive('editarAsientos');
  // Lo que lleva cada ficha, para leerlo con el nombre del asiento: el personaje que
  // ve quien mira (el de la partida o, con grimorio, el que ha anotado), la calavera y el sudario.
  const { porId, notas, anotar, todosPorId, notasRecordatorios, anotarRecordatorios, notasEscritas, escribirNota } = useFichas();
  // Cómo se ve si a un muerto le queda el voto (Preferencias > Interfaz): su vela, o el círculo en el sudario
  const estiloVoto = useMarcas().voto;
  // Con grimorio propio, lo anotado tapa lo que se ve de la partida (también en la propia)
  const personajeVisto = (a: (typeof plaza)[number]) =>
    modoFichas === 'grimorio' && notas[a.id] ? notas[a.id].personaje : a.personaje;
  // Los recordatorios que se ven: los de la partida (a quien ve el grimorio) y, con grimorio propio, los anotados
  const recordatoriosDe = (a: (typeof plaza)[number]) =>
    recordatoriosDeFicha(a, modoFichas === 'grimorio' ? notasRecordatorios : null);
  const fichaDe = (a: (typeof plaza)[number]) => {
    const personajeId = personajeVisto(a);
    const personaje = personajeId ? porId.get(personajeId) : undefined;
    return {
      personaje: personaje?.nombre ?? null,
      marcado: estado.calavera?.jugadorId === a.id,
      muerto: a.muerto,
      votoGastado: a.votoGastado,
      muertePendiente: a.muertePendiente,
      recordatorios: recordatoriosDe(a).map((r) => describirRecordatorio(r, todosPorId.get(r.personaje))),
      senal: senalamiento ? senalDeFicha(estado, senalamiento, a.id) : null,
    };
  };
  // Los personajes en juego (para quien mira): sus recordatorios salen primero al poner uno
  // En juego: los de las fichas y los NPCs (legendarios y lóricos), que también llevan recordatorios
  // (también quién es de verdad, por su «Is The …»)
  const identidades = plaza.flatMap((a) => (identidadDe(a).personaje ? [identidadDe(a).personaje!] : []));
  const enJuego = new Set([...plaza.map(personajeVisto).filter((id): id is string => !!id), ...identidades, ...estado.npcs]);
  // Con todos los personajes ya puestos (quien ve el grimorio), si el reparto no cuadra
  // lo más seguro es que alguien no sea lo que cree: faltan forasteros (el Borracho)
  // o esbirros (la Marioneta): lo dice el servidor. Sus recordatorios salen con los de los que están en juego.
  const probables = new Set(estado.probables);
  for (const id of probables) enJuego.add(id);
  // Quitar un recordatorio: el narrador, de la partida; un jugador, de su grimorio.
  // El botón desaparece: el foco vuelve a la ficha, que dice los que quedan.
  const anotadoPorMi = (jugadorId: string, r: Recordatorio) => !!notasRecordatorios[jugadorId]?.some((x) => x.id === r.id);
  const quitarRecordatorio = async (jugadorId: string, r: Recordatorio) => {
    if (anotadoPorMi(jugadorId, r)) {
      anotarRecordatorios(jugadorId, (notasRecordatorios[jugadorId] ?? []).filter((x) => x.id !== r.id));
    } else {
      const res = await accionesGrimorio.quitarRecordatorio(jugadorId, r.id);
      if (!res.ok) return onError(res.error);
    }
    window.setTimeout(() => document.getElementById(`sala-ficha-${jugadorId}-boton`)?.focus(), 0);
  };
  // La nota de cada asiento: la del narrador (a quien ve el grimorio) o, con grimorio
  // propio, la del jugador (en su navegador). La escriben el narrador y el jugador con grimorio.
  // Se ve como un pósit junto al cuadro que cada uno pliega o despliega en su pantalla.
  const [notaEditando, setNotaEditando] = useState<string | null>(null);
  const [notasPlegadas, setNotasPlegadas] = useState<ReadonlySet<string>>(() => new Set());
  const plegarNota = (jugadorId: string, plegada: boolean) =>
    setNotasPlegadas((s) => {
      const n = new Set(s);
      if (plegada) n.add(jugadorId);
      else n.delete(jugadorId);
      return n;
    });
  const notaDe = (a: (typeof plaza)[number]) => (modoFichas === 'grimorio' ? (notasEscritas[a.id] ?? null) : (estado.notas[a.id] ?? null));
  const escriboNotas = modoFichas === 'narrador' || modoFichas === 'grimorio';
  // Guarda la nota de un asiento (con null, la borra) y devuelve el error, o null si ha ido bien
  const guardarNota = async (jugadorId: string, texto: string | null): Promise<string | null> => {
    if (modoFichas === 'grimorio') {
      escribirNota(jugadorId, texto);
      return null;
    }
    const r = texto === null ? await accionesGrimorio.borrarNota(jugadorId) : await accionesGrimorio.nota(jugadorId, texto);
    return r.ok ? null : r.error;
  };

  // El Espía y la Viuda: el narrador les envía una copia del grimorio desde su despertar
  // (EnviarGrimorio); aquí, a ellos se les abre al llegar y la pueden volver a ver (y copiar en el suyo).
  const recibido = estado.grimorioRecibido;
  const [verRecibido, setVerRecibido] = useState(false);
  const horaRecibidoRef = useRef(recibido?.hora ?? null);
  useEffect(() => {
    const hora = recibido?.hora ?? null;
    if (hora !== null && hora !== horaRecibidoRef.current) {
      setVerRecibido(true);
      onAnuncio('despertar', 'El narrador te ha enviado el grimorio.');
    }
    horaRecibidoRef.current = hora;
    // Solo al llegar uno nuevo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recibido?.hora]);
  const copiarRecibido = () => {
    for (const f of recibido?.fichas ?? []) {
      anotar(f.jugadorId, { personaje: f.personaje, alineamiento: f.alineamiento });
      anotarRecordatorios(f.jugadorId, f.recordatorios.map((r) => ({ ...r, id: crypto.randomUUID() })));
    }
  };

  // Seguir al jugador de una ficha (no a uno mismo, ni editando asientos o revelando el grimorio)
  const seguirA = (ocupante: Participante | null) => {
    if (!seguimiento || editando || estado.revelacion || !ocupante || ocupante.id === estado.yo || ocupante.rol !== 'jugador') return undefined;
    return { siguiendo: seguimiento.siguiendo === ocupante.id, onAlternar: () => seguimiento.onAlternar(ocupante) };
  };

  // Lado de la plaza en pantalla, para los tamaños automáticos.
  const [ladoPlaza, setLadoPlaza] = useState(0);
  useEffect(() => {
    const plaza = plazaRef.current;
    if (!plaza) return;
    const observador = new ResizeObserver(([e]) => setLadoPlaza(e.contentRect.width));
    observador.observe(plaza);
    return () => observador.disconnect();
  }, []);
  const avatar = auto.avatar && ladoPlaza ? tamanoAvatarAuto(ladoPlaza, total) : manual.avatar;
  const tactil = useMedia(TACTIL);
  const ficha = auto.ficha ? tamanoFichaAuto(avatar, tactil) : manual.ficha;
  useEffect(() => {
    onTamanos({ avatar, ficha });
  }, [avatar, ficha, onTamanos]);
  const mover = useMoverAsientos({
    plaza,
    participantes,
    plazaRef,
    asientos: accionesParticipantes.asientos,
    onError,
    onAnuncio: (m) => onAnuncio('moverJugadores', m),
  });
  // Editando asientos, levantar a un jugador desde su asiento (el aviso «… se levanta» ya sale solo)
  const puedeLevantar = acciones.includes('sala:levantarJugador');
  const [levantando, setLevantando] = useState(false);
  const levantar = async (participanteId: string) => {
    setLevantando(true);
    const r = await accionesParticipantes.levantarJugador(participanteId);
    setLevantando(false);
    if (!r.ok) return onError(r.error);
    // El botón desaparece con el jugador: que el foco no se pierda
    document.getElementById('sala-asientos')?.focus();
  };
  const nominar = useNominacion({ estado, dia, onError, onAnuncio: (m) => onAnuncio('nominaciones', m) });
  // Asientos (desde 0) de quien nomina y del nominado, para las agujas.
  const { nominacion, revelacion } = estado;
  // Votación secreta (Organ Grinder): ni los votos que hacen falta ni el recuento
  const secreta = votacionOculta(estado);
  // Con el Gardener: arrastrar una ficha sobre otra (o «Intercambiar con…») intercambia sus personajes
  const puedeIntercambiar =
    acciones.includes('grimorio:intercambiar') && modoFichas === 'narrador' && !editando && !revelacion;
  const [intercambiando, setIntercambiando] = useState<string | null>(null);
  const intercambio = useIntercambiarFichas({
    activo: puedeIntercambiar,
    intercambiar: accionesGrimorio.intercambiar,
    onError,
    onHecho: (desde, hasta) =>
      onAnuncio('bolsa', `Fichas intercambiadas: ${nombreDeAsiento(estado, desde)} y ${nombreDeAsiento(estado, hasta)}.`),
  });
  // Cada ficha que se revela suelta el humo de su bando (sin él si se pide menos movimiento)
  const humoRef = useRef<HumoRevelacionHandle>(null);
  const menosMovimiento = useMenosMovimiento();
  // Revelando el grimorio (narradores): pulsar una ficha la revela a todos; «Terminar» revela las que quedan
  const puedeRevelar = acciones.includes('revelacion:revelarFicha');
  // La ficha revelada deja de ser un botón: el foco va a la siguiente boca abajo (en
  // el sentido del reloj) o, si era la última, al bando ganador.
  const revelar = async (jugadorId: string) => {
    const r = await accionesRevelacion.revelarFicha(jugadorId);
    if (!r.ok) {
      onError(r.error);
      return;
    }
    const i = plaza.findIndex((a) => a.id === jugadorId);
    const siguiente = [...plaza.slice(i + 1), ...plaza.slice(0, i)].find(
      (a) => !revelacion?.reveladas.includes(a.id),
    );
    window.setTimeout(() => document.getElementById(siguiente ? idRevelarFicha(siguiente.id) : ID_GANADOR)?.focus(), 0);
  };
  // Gardener: entregar los personajes repartidos. El botón desaparece: el foco va al
  // nombre del primer asiento, y se confirma
  const gardener = todosPorId.get('gardener');
  // Hace efectiva una muerte de la noche (el sudario semitransparente): ya la ven todos
  const anunciarMuerte = async (jugadorId: string) => {
    const r = await accionesGrimorio.confirmarMuerte(jugadorId);
    if (!r.ok) onError(r.error);
    else onAnuncio('muertes', `Muerte anunciada: ${nombreDeAsiento(estado, jugadorId)}.`);
  };
  // De noche, el sudario no anuncia: quita la marca (sigue vivo, y se va el «Dead» de quien lo mató)
  const quitarMarcaDeMuerte = async (jugadorId: string) => {
    const r = await accionesGrimorio.vida(jugadorId, false);
    if (!r.ok) onError(r.error);
    else onAnuncio('muertes', `Marca de muerte quitada: ${nombreDeAsiento(estado, jugadorId)}.`);
  };
  const deNoche = estado.fase.momento === 'noche';
  const entregarFichas = async () => {
    const r = await entregarFichasDeLaBolsa();
    if (!r.ok) return onError(r.error);
    onAnuncio('bolsa', 'Personajes entregados a los jugadores.');
    if (plaza[0]) window.setTimeout(() => document.getElementById(idNombreAsiento(plaza[0].id))?.focus(), 0);
  };
  const terminarRevelacion = async () => {
    const r = await accionesRevelacion.terminar();
    if (!r.ok) onError(r.error);
    else window.setTimeout(() => document.getElementById(ID_GANADOR)?.focus(), 0);
  };
  // El reloj del narrador: terminarlo (suena el gong; el foco, al botón que queda) o quitarlo sin más
  const terminarReloj = async () => {
    const r = await reloj.terminar();
    if (!r.ok) onError(r.error);
    else window.setTimeout(() => document.getElementById(ID_CANCELAR_RELOJ)?.focus(), 0);
  };
  // El del narrador virtual, quien lo añadió: suena el gong y la partida sigue (el reloj
  // cambia por el de la etapa siguiente, o se va): el foco, a los asientos
  const terminarRelojVirtual = async () => {
    const r = await narradorVirtual.terminarReloj();
    if (!r.ok) onError(r.error);
    else window.setTimeout(() => document.getElementById('sala-asientos')?.focus(), 0);
  };
  const cancelarReloj = async () => {
    const r = await reloj.quitar();
    if (!r.ok) return onError(r.error);
    onAnuncio('reloj', 'Reloj quitado.');
    window.setTimeout(() => document.getElementById('sala-asientos')?.focus(), 0);
  };
  const posicionDe = (id: string) => plaza.findIndex((a) => a.id === id);
  const agujas =
    nominacion && posicionDe(nominacion.desde) >= 0 && posicionDe(nominacion.hasta) >= 0
      ? { desde: posicionDe(nominacion.desde), hasta: posicionDe(nominacion.hasta) }
      : null;
  const participante = (id: string | null) => (id ? (participantes.find((p) => p.id === id) ?? null) : null);
  // Lo que se arrastra con el puntero: se dibuja siguiéndolo.
  const arrastrado = mover.activo?.modo === 'puntero' ? mover.activo : null;

  // Al sentarse o levantarse, el foco va al nombre del asiento («3, Ana
  // (tú)» / «Asiento 3, libre») cuando llegue el cambio.
  // Mi asiento en la última pintura (y su número), para saber si otro me ha levantado o cambiado de sitio.
  const miAsientoRef = useRef<string | null>(null);
  const miNumeroRef = useRef(0);
  useEffect(() => {
    const pendiente = focoAsientoRef.current;
    const antes = miAsientoRef.current;
    const numeroAntes = miNumeroRef.current;
    const ahora = plaza.find((a) => a.participanteId === yo)?.id ?? null;
    const numero = plaza.findIndex((a) => a.id === ahora) + 1;
    miAsientoRef.current = ahora;
    miNumeroRef.current = numero;

    if (pendiente) {
      const jugador = plaza.find((a) => a.id === pendiente.jugadorId);
      if (jugador && (jugador.participanteId === yo) !== pendiente.sentado) return; // aún no ha llegado
      focoAsientoRef.current = null;
      document.getElementById(idNombreAsiento(pendiente.jugadorId))?.focus();
      return;
    }

    // Me han levantado (un narrador, o ha eliminado mi asiento): se avisa, y si el
    // foco se ha perdido (estaba en «Levantarse del asiento» del menú, que ya no
    // existe), va al asiento.
    // Si he pasado a narrador, ya se avisa de eso (SalaJuego).
    const narro = participantes.some((p) => p.id === yo && p.rol === 'narrador');
    // Me han cambiado de sitio: al mezclar, el jugador se mueve con todo lo suyo (su id), y cambia su número
    if (antes && ahora && (antes !== ahora || numero !== numeroAntes)) {
      onAnuncio('miAsiento', `Ahora estás en el asiento ${numero}.`);
      return;
    }
    if (antes && antes !== ahora) {
      const sigue = plaza.some((a) => a.id === antes);
      if (!narro) onAnuncio('miAsiento', sigue ? 'Te han levantado del asiento.' : 'Se ha eliminado tu asiento.');
      const perdido = !document.activeElement || document.activeElement === document.body;
      if (perdido) document.getElementById(sigue ? idNombreAsiento(antes) : 'sala-asientos')?.focus();
    }
  });

  const sentarse = async (jugadorId: string) => {
    focoAsientoRef.current = { jugadorId, sentado: true };
    const r = await accionesParticipantes.sentarse(jugadorId);
    if (!r.ok) {
      focoAsientoRef.current = null;
      onError(r.error);
    }
  };

  const cambiar = async (cambio: 'añadir' | 'quitar' | 'mezclar') => {
    if (pidiendo) return;
    setPidiendo(true);
    const r = await accionesParticipantes.asientos({ cambio });
    setPidiendo(false);
    if (!r.ok) onError(r.error);
    // Al mezclar no cambia nada donde está el foco: se le dice al lector.
    else if (cambio === 'mezclar') onAnuncio('mezclar', 'Jugadores mezclados.');
  };

  // Sin `disabled` (tiraría el foco al body): se marcan y no hacen nada.
  const sinMas = total >= ASIENTOS_MAX;
  const sinAsientos = total === 0;
  const pocosParaMezclar = !plaza.some((a) => a.participanteId);
  // Las fichas solo se ven (sin menú, sin seguir ni despertares): el asiento ya dice lo que lleva la suya
  const capaOculta = modoFichas === 'ver' && !seguimiento && !despertares;
  // Algo en el centro de la plaza (ver abajo): la ciudad se vela para dejarlo leer
  // Con narrador virtual, de día, el jugador sentado tiene su panel (Defensa, Voto, Listo…)
  // En privados y puesta en común ya lo dice el reloj: el panel, solo en las nominaciones
  const panelDiaVirtual = !!miAsiento && estado.narradorVirtual?.etapa === 'nominaciones';
  const centroOcupado = !!(
    estado.reloj ||
    nominacion?.cuentaAtrasFin ||
    nominar.panel ||
    nominar.cancelar ||
    eleccion ||
    editando ||
    revelacion ||
    estado.fichasRetenidas ||
    senalamiento ||
    panelDiaVirtual
  );

  return (
    <div
      ref={plazaRef}
      // isolate: las capas de la plaza (fichas, agujas, centro) no compiten con la cabecera y sus menús.
      // El margen de arriba es para el nombre del asiento de «las 12», que va encima de su cuadro (fuera
      // de la plaza): con él caben dos líneas sin meterse bajo la cabecera; se descuenta del lado máximo,
      // como el alto de la cabecera (el que tenga: con la cartela de una skin es más alta).
      className="sala-plaza-halo relative isolate mx-auto mt-6 aspect-square w-full max-w-[calc(100vh-var(--sala-cabecera-alto,3.75rem)-5.75rem)]"
      // Los tamaños de la plaza (automáticos o no) para sus asientos y fichas.
      style={{ '--sala-avatar': `${avatar}px`, '--sala-ficha': `${ficha}px`, '--sala-retiro': ESCALA_RETIRO } as CSSProperties}
    >
      {/* La ciudad, en el hueco que dejan las fichas: la primera, así queda debajo de todo (botc.css, sala-plaza-ciudad) */}
      {ciudad && (
        <div className="sala-plaza-ciudad hidden sm:block" data-velada={centroOcupado || undefined}>
          {ciudad}
        </div>
      )}
      {total > 0 ? (
        <ol id="sala-asientos" tabIndex={-1} aria-label="Asientos" className="focus:outline-none">
          {plaza.map((a, i) => {
            // Editando, se ve el movimiento provisional (si se está moviendo a alguien).
            const visible = editando ? mover.ocupanteVisible(a) : a.participanteId;
            const ocupante = participante(visible);
            const real = participante(a.participanteId);
            // Eligiendo en la plaza para el despertar: las elegidas, marcadas (se quitan al pulsarlas); el resto, candidatas
            const eligiendo = eleccion
              ? eleccion.elegidos.includes(a.id)
                ? { papel: 'elegida' as const, onPulsar: () => eleccion.onQuitar?.(a.id), accion: eleccion.onQuitar ? 'Quitar' : 'Elegido' }
                : eleccion.excluidos.includes(a.id)
                  ? undefined
                  : { papel: 'candidata' as const, onPulsar: () => eleccion.onElegir(a.id), accion: 'Elegir' }
              : senalo
                ? eligiendoSenal(a.id)
                : nominar.eligiendo(a.id);
            const seguir = seguirA(ocupante);
            // La luna del despertar (narradores, y visitantes que ven el grimorio) también se pulsa
            const conLuna = !!despertares?.hilos.has(a.id) && !editando;
            const soloSeVe = modoFichas === 'ver' && !eligiendo && !seguir && !conLuna;
            // La vela del muerto, si se ha elegido (si no, el círculo va en el sudario)
            const conVela = a.muerto && estiloVoto === 'vela';
            const posRecordatorios = posicionRecordatorios(i, total, conVela);
            // Conversando en privado: el asiento entero se retira hacia el fondo
            const retirado = !!ocupante && conQuienConversa(estado, ocupante.id) !== undefined;
            return (
              // Cada asiento con su ficha justo después: el lector los lee juntos, asiento a asiento.
              // El li no tiene caja (contents): el asiento y la capa de su ficha se colocan respecto a la plaza.
              <li key={a.id} className="contents">
                {/* Centrado en su punto sin transform ni z-index (una caja de 0×0 que centra el asiento): así no
                    forma su propio plano y, dentro, el cuadro queda bajo las fichas mientras la mano y los
                    botones de llamada (z-[25], ver Asiento) pasan por encima de ellas */}
                <div
                  data-asiento={a.id}
                  className="absolute flex h-0 w-0 items-center justify-center transition-[left,top] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
                  style={posicion(i, total, retirado)}
                >
                  <div className="relative shrink-0">
                    <Asiento
                      id={a.id}
                      numero={i + 1}
                      ocupante={ocupante}
                      esYo={visible === yo}
                      puedeSentarse={puedeSentarse}
                      onSentarse={() => sentarse(a.id)}
                      destino={editando && !!mover.activo && mover.activo.hasta === a.id && mover.activo.hasta !== mover.activo.desde}
                      // Mitad inferior de la plaza (entre las 3 y las 9, sin contarlas): nombre debajo
                      nombreAbajo={-Math.cos(anguloAsiento(i, total)) > 0.01}
                      angulo={anguloAsiento(i, total)}
                      contacto={ocupante ? contacto?.(ocupante) : undefined}
                      // De noche, el narrador: el ojo que le despierta (o abre su despertar); también en un asiento libre
                      despertar={despertarDe(a.id)}
                      video={ocupante ? pistas.get(ocupante.id)?.video : undefined}
                      espejo={!!ocupante && ocupante.id === estado.yo}
                      hablando={!!ocupante && !!pistas.get(ocupante.id)?.hablando}
                      enConversacion={ocupante ? conQuienConversa(estado, ocupante.id) : undefined}
                      // Micro cerrado en la plaza (quien conversa en privado ya lleva su icono)
                      silenciado={
                        !!ocupante &&
                        !!pistas.get(ocupante.id) &&
                        !pistas.get(ocupante.id)!.microfono &&
                        !estado.conversaciones.some((c) => c.miembros.includes(ocupante.id))
                      }
                      asa={editando && real && (
                          <>
                            <AsaMover
                              {...mover.propsAsa(a.id)}
                              nombre={real.nombre}
                              numero={i + 1}
                              // En la esquina del lado en el que se sienta (los de la mitad derecha, a la derecha)
                              lado={Math.sin(anguloAsiento(i, total)) > 0.01 ? 'derecha' : 'izquierda'}
                            />
                            {puedeLevantar && (
                              <AsaLevantar
                                nombre={real.nombre}
                                numero={i + 1}
                                lado={Math.sin(anguloAsiento(i, total)) > 0.01 ? 'derecha' : 'izquierda'}
                                desactivado={!!mover.activo || levantando}
                                onLevantar={() => void levantar(real.id)}
                              />
                            )}
                          </>
                        )}
                      ficha={fichaDe(a)}
                      siguiendo={!!ocupante && seguimiento?.siguiendo === ocupante.id}
                      // Su mano levantada sale del cuadro (en una nominación va en la ficha)
                      mano={
                        ocupante &&
                        !nominacion && (
                          <ManoLevantada levantada={ocupante.manoLevantada} dos={ocupante.dosManos} forma={ocupante.formaMano} estilo={ocupante.estiloMano} enNominacion={false} />
                        )
                      }
                    />
                    {/* La nota: un pósit hacia fuera de la plaza (a la izquierda o a la derecha del cuadro) */}
                    {!editando && (
                      <NotaAsiento
                        jugadorId={a.id}
                        nombre={describirAsiento(i + 1, ocupante)}
                        nota={notaDe(a)}
                        editable={escriboNotas}
                        lado={Math.sin(anguloAsiento(i, total)) < -0.01 ? 'izquierda' : 'derecha'}
                        plegada={notasPlegadas.has(a.id)}
                        editando={notaEditando === a.id}
                        onPlegar={(plegada) => plegarNota(a.id, plegada)}
                        onEditar={() => setNotaEditando(a.id)}
                        onTerminar={() => setNotaEditando((n) => (n === a.id ? null : n))}
                        onGuardar={(texto) => guardarNota(a.id, texto)}
                      />
                    )}
                  </div>
                </div>
                {/* Su ficha, hacia dentro del círculo y por encima de los cuadros (z-index). La capa ocupa
                    toda la plaza (las fichas se colocan respecto a ella, como los asientos) y no captura el
                    ratón, así que lo que tapa se sigue pudiendo pulsar. Al pasar el ratón o con el foco, por
                    encima de las de los demás; con su menú abierto, también de las agujas y del centro.
                    Solo se ve (sin menú): fuera del árbol de accesibilidad, salvo las que se pueden seguir. */}
                <div
                  aria-hidden={capaOculta || undefined}
                  className="pointer-events-none absolute inset-0 z-10 hover:z-20 focus-within:z-20 has-[[aria-expanded=true]]:z-40"
                >
                  <div
                    {...intercambio.propsFicha(a.id)}
                    aria-hidden={soloSeVe || undefined}
                    // La ficha con el menú abierto, por encima de las demás (si no, su menú quedaría debajo).
                    // Arrastrándola (Gardener), se queda en tenue; aquella sobre la que se soltaría, resaltada.
                    // Conversando en privado, encoge y se aleja con su asiento (sala-retiro-ficha)
                    data-retirado={retirado || undefined}
                    className={`sala-retiro-ficha absolute -translate-x-1/2 -translate-y-1/2 rounded-full has-[[aria-expanded=true]]:z-50 ${soloSeVe ? '' : 'pointer-events-auto'} ${
                      puedeIntercambiar ? 'touch-none' : ''
                    } ${intercambio.arrastre?.desde === a.id ? 'opacity-40' : ''} ${
                      intercambio.arrastre?.hasta === a.id ? 'ring-4 ring-gold-bright ring-offset-2 ring-offset-background' : ''
                    }`}
                    style={posicionFicha(i, total, retirado)}
                  >
                    <FichaAsiento
                      jugador={a}
                      marcado={estado.calavera?.jugadorId === a.id}
                      numero={i + 1}
                      ocupante={ocupante}
                      modo={modoFichas}
                      grimorio={accionesGrimorio}
                      dia={dia}
                      onError={onError}
                      onNominar={nominar.onNominar?.(a.id)}
                      yaNomino={nominar.yaNomino(a.id)}
                      opcionesJugador={opcionesJugador(a.id)}
                      listo={!!ocupante && listos.has(ocupante.id)}
                      eligiendo={eligiendo}
                      voto={nominacion?.votacion?.resultados[a.id]}
                      reloj={!!nominacion && !revelacion}
                      deNoche={estado.fase.momento === 'noche'}
                      despertar={despertarDe(a.id)}
                      seguir={seguir}
                      enJuego={enJuego}
                      probables={probables}
                      senal={senalamiento ? senalDeFicha(estado, senalamiento, a.id) : null}
                      onLilmonsta={
                        acciones.includes('senalamiento:lilmonsta') && !editando
                          ? () => void senalamientos.lilmonsta().then((r) => !r.ok && onError(r.error))
                          : undefined
                      }
                      onEscribirNota={
                        escriboNotas && !editando
                          ? () => {
                              plegarNota(a.id, false);
                              setNotaEditando(a.id);
                            }
                          : undefined
                      }
                      conNota={!!notaDe(a)}
                      onIntercambiar={puedeIntercambiar ? () => setIntercambiando(a.id) : undefined}
                      revelando={
                        revelacion
                          ? {
                              revelada: revelacion.reveladas.includes(a.id),
                              onRevelar: puedeRevelar ? () => void revelar(a.id) : undefined,
                            }
                          : undefined
                      }
                      onHumo={(ancla, bando) => humoRef.current?.soltar(ancla, bando)}
                    />
                    {a.muertePendiente && acciones.includes('grimorio:confirmarMuerte') && !editando && (
                      // La muerte de la noche, por anunciar: el sudario semitransparente es un botón. De día
                      // la hace efectiva (la ven todos); de noche, le quita la marca (se anuncia desde el
                      // menú de la ficha). Al pasar el ratón o con el foco se ve ya entero.
                      <button
                        type="button"
                        onClick={() => void (deNoche ? quitarMarcaDeMuerte(a.id) : anunciarMuerte(a.id))}
                        className="group/sudario absolute left-1/2 top-[-6%] z-10 h-[56%] w-[42%] -translate-x-1/2 cursor-pointer rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                      >
                        <span
                          className="sala-sudario mx-auto block aspect-[143/200] h-full opacity-0 drop-shadow-[0_0_6px_rgba(212,175,106,0.6)] transition-opacity group-hover/sudario:opacity-100 group-focus-visible/sudario:opacity-100 motion-reduce:transition-none"
                        />
                        <span className="sr-only">
                          {deNoche ? 'Quitar la marca de muerte de' : 'Anunciar la muerte de'} {nombreDeAsiento(estado, a.id)}
                        </span>
                      </button>
                    )}
                    {conLuna && despertares && (
                      // El despertar: una luna con cara sobre toda la ficha (como la calavera), color
                      // hueso con contorno de tinta; dorada y con un halo quieto (y lo dice) si el
                      // jugador ha mandado algo que el narrador no ha visto. Solo la luna recibe el
                      // clic (lo vuelve a abrir): el resto de la ficha sigue abriendo su menú.
                      <button
                        id={idLunaFicha(a.id)}
                        type="button"
                        onClick={() => despertares.onAbrir(a.id)}
                        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <IconoDespertar nueva={despertares.noLeidos.has(a.id)} entendido={despertares.entendidos.has(a.id)} className="w-[72%]" />
                        <span className="sr-only">
                          {a.participanteId === estado.yo ? 'Tu despertar' : `Despertar de ${nombreDeAsiento(estado, a.id)}`}
                          {despertares.entendidos.has(a.id) ? ', entendido' : ''}
                          {despertares.noLeidos.has(a.id) ? ', mensajes nuevos' : ''}
                        </span>
                      </button>
                    )}
                    {ocupante && nominacion && (
                      // En una nominación, la mano levantada va grande en el centro de la ficha (fuera
                      // de ellas sale del cuadro, en Asiento); se dice en el nombre de la ficha y en los avisos
                      <ManoLevantada levantada={ocupante.manoLevantada} dos={ocupante.dosManos} forma={ocupante.formaMano} estilo={ocupante.estiloMano} enNominacion />
                    )}
                  </div>
                  {conVela && (
                    // La vela, entre la ficha y sus recordatorios: encendida mientras le queda el voto.
                    // Solo visual: el nombre del asiento ya dice si le queda
                    <div
                      className="pointer-events-none absolute w-[calc(var(--sala-ficha,4.5rem)*0.5)] -translate-x-1/2 -translate-y-1/2"
                      style={posicionVela(i, total)}
                    >
                      <VelaVoto encendida={!a.votoGastado} className="aspect-[60/64] w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.7)]" />
                    </div>
                  )}
                  {/* Sus recordatorios, después de la ficha (en el orden del tabulador también) */}
                  {!revelacion && (
                    <RecordatoriosFicha
                      recordatorios={recordatoriosDe(a)}
                      style={posRecordatorios.style}
                      hacia={posRecordatorios.hacia}
                      puedeQuitar={(r) => modoFichas === 'narrador' || anotadoPorMi(a.id, r)}
                      onQuitar={(r) => void quitarRecordatorio(a.id, r)}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        !editando && (
          <p className="absolute inset-0 flex items-center justify-center text-on-surface-muted">
            La plaza no tiene asientos.
          </p>
        )
      )}

      {editando && (
        <p id={ID_AYUDA_MOVER} className="sr-only">
          Intro o Espacio para coger y soltar, flechas para elegir asiento, Escape para cancelar.
        </p>
      )}

      {arrastrado && (
        // El jugador que se arrastra, siguiendo al puntero (solo visual)
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-80"
          style={{ left: arrastrado.x, top: arrastrado.y }}
        >
          <CuadroAvatar imagen={participante(plaza.find((a) => a.id === arrastrado.desde)?.participanteId ?? null)?.avatar} />
        </div>
      )}

      {intercambio.arrastre && (
        // La ficha que se arrastra (Gardener), siguiendo al puntero (solo visual)
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-90 drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]"
          style={{ left: intercambio.arrastre.x, top: intercambio.arrastre.y }}
        >
          {(() => {
            const a = plaza.find((x) => x.id === intercambio.arrastre!.desde);
            const p = a?.personaje ? todosPorId.get(a.personaje) : undefined;
            return <FichaRedonda viajero={p?.tipo === 'traveller'}>{p && <PersonajeEnFicha personaje={p} alineamiento={a!.alineamiento} />}</FichaRedonda>;
          })()}
        </div>
      )}
      {nominar.preguntaEspia && <DialogoRegistroEspia {...nominar.preguntaEspia} />}
      {dialogoVirtual === 'artista' && miAsiento && (
        <DialogoArtista
          estado={estado}
          miAsiento={miAsiento}
          libre={estado.narradorVirtual?.id === 'jarvis'}
          preguntar={(datos) => narradorVirtual.declarar('artista', datos)}
          onCerrar={() => setDialogoVirtual(null)}
        />
      )}
      {dialogoVirtual === 'patoso' && miAsiento && (
        <DialogoPatoso estado={estado} miAsiento={miAsiento} obligado={soyPatoso} declararse={(datos) => narradorVirtual.declarar('patoso', datos)} onCerrar={() => setDialogoVirtual(null)} />
      )}
      {intercambiando && (
        <DialogoIntercambio
          ficha={nombreDeAsiento(estado, intercambiando)}
          otras={plaza
            .filter((a) => a.id !== intercambiando)
            .map((a) => ({
              jugadorId: a.id,
              nombre: describirAsiento(plaza.indexOf(a) + 1, participante(a.participanteId)),
              personaje: a.personaje ? todosPorId.get(a.personaje) : undefined,
            }))}
          onElegir={(hasta) => void intercambio.intercambiar(intercambiando, hasta)}
          onCerrar={() => setIntercambiando(null)}
        />
      )}

      <Ondas ondas={ondas} total={total} />

      {senalamiento && <ManosSenalamiento estado={estado} senalamiento={senalamiento} miAsiento={miAsiento} />}

      {revelacion && !menosMovimiento && <HumoRevelacion ref={humoRef} />}
      {/* Todas reveladas: el bando ganador, en grande (se anuncia aparte) */}
      {revelacion?.terminada && (
        <AnuncioGanador
          ganador={revelacion.ganador}
          causas={(revelacion.causas ?? []).flatMap((id) => {
            const causa = CAUSAS_FINAL.find((c) => c.personaje === id);
            const p = todosPorId.get(id);
            return causa ? [{ nombre: p?.nombre.texto ?? id, lang: p?.nombre.lang ?? 'en', texto: causa.texto }] : [];
          })}
        />
      )}

      {/* El grimorio que me ha enviado el narrador (Espía, Viuda): en la esquina de la plaza, para volver a verlo */}
      {recibido && (
        <button
          type="button"
          onClick={() => setVerRecibido(true)}
          className="absolute left-0 top-0 z-20 flex items-center gap-1.5 rounded-full border border-gold/50 bg-background/85 px-3 py-1.5 font-ui text-xs font-semibold text-gold-bright shadow hover:border-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main"
        >
          <BookOpen size={14} aria-hidden="true" />
          Grimorio del narrador
        </button>
      )}
      {recibido && verRecibido && (
        <GrimorioRecibido
          grimorio={recibido}
          nombres={nombresDeAsientos(estado)}
          onCopiar={modoFichas === 'grimorio' ? copiarRecibido : undefined}
          onCerrar={() => setVerRecibido(false)}
        />
      )}

      {/* El gong del narrador: el aviso de volver a la plaza, alrededor de la plaza */}
      <AvisoGong
        gong={estado.gong}
        ahora={estado.ahora}
        noche={estado.fase.momento === 'noche'}
        plazaRef={plazaRef}
        onAnuncio={(m) => onAnuncio('gong', m)}
      />

      {agujas && (
        <Agujas
          total={total}
          desde={agujas.desde}
          hasta={agujas.hasta}
          votacion={
            nominacion?.votacion
              ? {
                  // La aguja va ya hacia la siguiente ficha y llega justo cuando el
                  // servidor la cuenta (cada paso dura lo mismo); al terminar, en el nominado.
                  paso: Math.min(nominacion.votacion.paso + 1, nominacion.votacion.orden.length),
                  segundosPorFicha: estado.configuracion.segundosPorFicha,
                }
              : undefined
          }
        />
      )}

      {nominacion && !nominar.panel && (
        // Debajo del eje de las agujas: los votos que hacen falta (el narrador lo ve en su panel)
        // (con la votación secreta, no se sabe: solo que lo es)
        <p className="absolute left-1/2 top-[calc(50%+3rem)] z-30 -translate-x-1/2 whitespace-nowrap rounded border border-gold/30 bg-background/80 px-3 py-1 font-ui text-sm font-semibold tracking-wide text-on-surface-bright">
          {nominacion.expulsion && 'Expulsión · '}
          {secreta ? 'Votación secreta' : hacenFalta(nominacion.votosNecesarios)}
        </p>
      )}

      {/* El centro de la plaza: el reloj del narrador y la cuenta atrás (todos), el panel
          de la nominación y el de editar asientos (narradores). Por encima de las agujas. */}
      {centroOcupado && (
        <div className="absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
          {estado.reloj && (
            <RelojSala
              key={estado.reloj.inicio}
              reloj={estado.reloj}
              desfase={desfaseReloj}
              onAnuncio={(texto) => onAnuncio('reloj', texto)}
              onTerminar={
                acciones.includes('reloj:terminar')
                  ? () => void terminarReloj()
                  : acciones.includes('narradorVirtual:terminarReloj')
                    ? () => void terminarRelojVirtual()
                    : undefined
              }
              onCancelar={acciones.includes('reloj:quitar') ? () => void cancelarReloj() : undefined}
            />
          )}
          {/* Gardener: los personajes repartidos esperan a que el narrador los entregue */}
          {estado.fichasRetenidas &&
            (acciones.includes('preparacion:entregarFichas') ? (
              <button
                type="button"
                onClick={() => void entregarFichas()}
                className="group flex flex-col items-center gap-2 rounded-lg p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main"
              >
                {gardener && (
                  <span aria-hidden="true" className="block transition-transform group-hover:scale-105 motion-reduce:transition-none" style={{ '--sala-ficha': '6rem' } as CSSProperties}>
                    <FichaRedonda>
                      <PersonajeEnFicha personaje={gardener} alineamiento={null} />
                    </FichaRedonda>
                  </span>
                )}
                <span className={botonPrincipal}>
                  Entregar los personajes
                </span>
              </button>
            ) : (
              <p className="max-w-56 sala-cofre p-3 text-center text-sm text-on-surface-muted">
                El narrador aún no ha entregado los personajes.
              </p>
            ))}
          {revelacion && !revelacion.terminada && acciones.includes('revelacion:terminar') && (
            <div className="flex max-w-56 flex-col items-center gap-2 sala-cofre p-4 text-center">
              <p className="text-sm text-on-surface-muted">Pulsa cada ficha para revelarla a todos.</p>
              <button type="button" onClick={() => void terminarRevelacion()} className={botonPrincipal}>
                Terminar revelación
              </button>
            </div>
          )}
          {nominacion?.votacion && secreta ? null : nominacion?.votacion ? (
            // Votando: los votos que lleva, en grande (se anuncian al terminar); en la secreta, nada
            <p
              aria-hidden="true"
              className="font-teutonic1 text-5xl leading-none text-gold-bright drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
            >
              {nominacion.votacion.votos === 1 ? '1 voto' : `${nominacion.votacion.votos} votos`}
            </p>
          ) : nominacion?.cuentaAtrasFin && (
            <CuentaAtras
              key={nominacion.cuentaAtrasFin}
              fin={nominacion.cuentaAtrasFin}
              desfase={desfaseReloj}
              onTermina={() => onAnuncio('cuentaAtras', 'Tiempo.')}
            />
          )}
          {senalamiento && (
            <PanelSenalamiento
              estado={estado}
              senalamiento={senalamiento}
              congelado={senalCongelada}
              desfase={desfaseReloj}
              puedoSenalar={senalo}
              onTerminar={acciones.includes('senalamiento:terminar') ? () => void terminarSenalamiento() : undefined}
              // Lo que queda dentro del círculo de las fichas (con la distancia por defecto), con margen
              anchoMax={Math.max(180, (ladoPlaza || 600) - avatar - 0.75 * (avatar + ficha) - 1.8 * ficha)}
            />
          )}
          {eleccion && (
            // Eligiendo para el despertar (su ventana está escondida): para qué y cómo volver sin elegir
            <div className="flex max-w-60 flex-col items-center gap-2 sala-cofre p-4 text-center">
              <p className="text-sm text-on-surface">{eleccion.texto}</p>
              <button type="button" onClick={eleccion.onCancelar} className={botonSecundario}>
                Cancelar
              </button>
            </div>
          )}
          {nominar.cancelar && (
            <div className="sala-cofre p-4">
              <button type="button" onClick={nominar.cancelar} className={botonSecundario}>
                Cancelar nominación
              </button>
            </div>
          )}
          {nominar.panel && (
            <div className="sala-cofre p-4">
              <PanelNominacion {...nominar.panel} />
            </div>
          )}
          {panelDiaVirtual && (
            <div className="sala-cofre p-4">
              <PanelDiaVirtual estado={estado} turno={narradorVirtual.turno} onError={onError} />
            </div>
          )}
          {editando && (
            <div className="flex flex-col items-center gap-3 sala-cofre p-4">
              <p aria-live={ariaLiveAsientos} className="text-sm text-on-surface-muted">
                {textoAsientos(total)}
              </p>
              <button
                ref={anadirRef}
                type="button"
                onClick={() => !sinMas && cambiar('añadir')}
                aria-disabled={sinMas || pidiendo}
                className={`${botonPrincipal} w-full`}
              >
                Añadir asiento
              </button>
              <button
                type="button"
                onClick={() => !sinAsientos && cambiar('quitar')}
                aria-disabled={sinAsientos || pidiendo}
                className={`${botonPrincipal} w-full`}
              >
                Eliminar asiento
              </button>
              <button
                type="button"
                onClick={() => !pocosParaMezclar && cambiar('mezclar')}
                aria-disabled={pocosParaMezclar || pidiendo}
                className={`${botonPrincipal} w-full`}
              >
                Mezclar
              </button>
              <button type="button" onClick={onTerminar} className={`${botonSecundario} w-full`}>
                Terminar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Plaza;
