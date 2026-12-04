import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { notifySessionExpired } from '../utils/session';
import { API_BOTC } from '../utils/api';
import type { SalaDto } from '../tiposApi/dto/sala/SalaDto';
import type { ResultadoAccion } from '../tiposApi/tipos/sala/ResultadoAccion';
import type { ResultadoBolsaAlAzar } from '../tiposApi/tipos/sala/ResultadoBolsaAlAzar';
import type { ConfiguracionDto } from '../tiposApi/dto/partida/ConfiguracionDto';
import type { FichaEnviadaDto } from '../tiposApi/dto/grimorio/FichaEnviadaDto';
import type { MensajeChatDto } from '../tiposApi/dto/chat/MensajeChatDto';
import type { SusurroDto } from '../tiposApi/dto/chat/SusurroDto';
import type { Alineamiento } from '../tiposApi/tipos/Alineamiento';
import type { GuionNarrable } from '../tiposApi/interfaces/GuionNarrable';
import type { GuionResuelto } from './guiones';
import type { Envio } from './despertar';

// Lo que manda y recibe la API de Clocktower online, descrito por el cliente en tiposApi.
// Se reexporta aquí para que la sala lo siga importando de useSala.
export type { EleccionDespertar } from '../tiposApi/interfaces/despertar/EleccionDespertar';
export type { MensajeDespertar } from '../tiposApi/interfaces/despertar/MensajeDespertar';
export type { OpcionDespertar } from '../tiposApi/interfaces/despertar/OpcionDespertar';
export type { AvisoHabilidad } from '../tiposApi/tipos/despertar/AvisoHabilidad';
export type { EnvioDespertar } from '../tiposApi/tipos/despertar/EnvioDespertar';
export type { Registro } from '../tiposApi/tipos/despertar/Registro';
export type { DespertarDto } from '../tiposApi/dto/despertar/DespertarDto';
export type { HabilidadNocheDto } from '../tiposApi/dto/despertar/HabilidadNocheDto';
export type { Recordatorio } from '../tiposApi/interfaces/Recordatorio';
export type { FichaEnviadaDto } from '../tiposApi/dto/grimorio/FichaEnviadaDto';
export type { GrimorioEnviadoDto } from '../tiposApi/dto/grimorio/GrimorioEnviadoDto';
export type { Alineamiento } from '../tiposApi/tipos/Alineamiento';
export type { JugadorDto } from '../tiposApi/dto/JugadorDto';
export type { FormaMano } from '../tiposApi/tipos/participante/FormaMano';
export type { Persona } from '../tiposApi/tipos/participante/Persona';
export type { Rol } from '../tiposApi/tipos/participante/Rol';
export type { ParticipanteDto } from '../tiposApi/dto/ParticipanteDto';
export type { Distribucion } from '../tiposApi/interfaces/partida/Distribucion';
export type { Fase } from '../tiposApi/interfaces/partida/Fase';
export type { RegistroVotacion } from '../tiposApi/interfaces/partida/RegistroVotacion';
export type { ConfiguracionDto } from '../tiposApi/dto/partida/ConfiguracionDto';
export type { NominacionDto } from '../tiposApi/dto/partida/NominacionDto';
export type { RelojDto } from '../tiposApi/dto/partida/RelojDto';
export type { RevelacionDto } from '../tiposApi/dto/partida/RevelacionDto';
export type { SenalamientoDto } from '../tiposApi/dto/partida/SenalamientoDto';
export type { VotacionDto } from '../tiposApi/dto/partida/VotacionDto';
export type { ConversacionDto } from '../tiposApi/dto/sala/ConversacionDto';
export type { InvitacionDto } from '../tiposApi/dto/sala/InvitacionDto';
export type { RepartoDto } from '../tiposApi/dto/sala/RepartoDto';
export type { SalaDto } from '../tiposApi/dto/sala/SalaDto';
export type { ResultadoAccion } from '../tiposApi/tipos/sala/ResultadoAccion';
export type { ResultadoBolsaAlAzar } from '../tiposApi/tipos/sala/ResultadoBolsaAlAzar';
export { SALA_SENALAMIENTO as SENALAMIENTO } from '../tiposApi/dto/partida/SenalamientoDto';

/** El pase para conectarse al servidor de vídeo. */
export type PaseVideo = { ok: true; url: string; token: string } | { ok: false; error: string };

/**
 * `expulsada`: la misma cuenta entró en la sala desde otra ventana.
 * `expulsadaPorNarrador`: un narrador la ha sacado de la sala.
 * En los dos casos no se reintenta la conexión.
 */
export type SalaConexion = 'conectando' | 'conectada' | 'reconectando' | 'expulsada' | 'expulsadaPorNarrador' | 'error';

const CLIENTE_KEY = 'sala:cliente';

/** Id de esta pestaña para recuperar el sitio en la sala si se recarga o se corta. */
function clienteId(): string | null {
  try {
    let id = sessionStorage.getItem(CLIENTE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(CLIENTE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/**
 * Conexión con la sala en tiempo real. Con `token` se entra con la cuenta de la
 * web; si no, con `nombre` como invitado. Al desmontarse se sale de la sala.
 */
export function useSala(
  token: string | null,
  nombre: string | null,
  /** Nombre y avatar preferidos para la sala; se mandan al conectar, no reconectan al cambiar. */
  perfil: { alias: string; avatar: string },
  avisos: {
    /** Cada estado nuevo junto al anterior, para avisar de cambios. */
    alCambiar?: (anterior: SalaDto | null, nuevo: SalaDto) => void;
    /** El servidor no deja entrar como invitado con ese nombre: ya lo usa otro. */
    alNombreOcupado?: () => void;
    /** Ha cambiado el guion de la sala (no al entrar, cuando llega el que ya había). */
    alCambiarGuion?: (guion: GuionResuelto | null) => void;
    /** Ha llegado un mensaje de texto (también los propios). */
    alMensaje?: (mensaje: MensajeChatDto) => void;
    /** Dos jugadores se han escrito en privado: las ondas de un asiento al otro. */
    alSusurro?: (susurro: SusurroDto) => void;
    /** El narrador virtual dice algo (para oírlo con la voz del navegador). */
    alVoz?: (texto: string) => void;
  } = {},
) {
  const [estado, setEstado] = useState<SalaDto | null>(null);
  const [conexion, setConexion] = useState<SalaConexion>('conectando');
  // El guion de la sala: llega aparte del estado (solo al entrar y cuando cambia).
  const [guion, setGuion] = useState<GuionResuelto | null>(null);
  // Diferencia entre el reloj del servidor y el de aquí (ms), para las cuentas atrás.
  const [desfaseReloj, setDesfaseReloj] = useState(0);
  // Los mensajes de texto que se pueden leer (el historial llega al entrar y se le añaden los nuevos).
  const [mensajes, setMensajes] = useState<MensajeChatDto[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const avisosRef = useRef(avisos);
  const perfilRef = useRef(perfil);
  useEffect(() => {
    avisosRef.current = avisos;
    perfilRef.current = perfil;
  });

  useEffect(() => {
    const url = new URL(API_BOTC, window.location.href);
    const socket = io(url.origin, {
      path: `${url.pathname.replace(/\/$/, '')}/socket.io`,
      // Se evalúa en cada (re)conexión: así lleva el perfil vigente.
      auth: (cb) =>
        cb({
          ...(token ? { token } : { nombre }),
          alias: perfilRef.current.alias,
          avatar: perfilRef.current.avatar,
          clienteId: clienteId(),
        }),
    });
    socketRef.current = socket;

    let anterior: SalaDto | null = null;
    let expulsada = false;
    let guionRecibido = false;
    socket.on('sala:guion', (nuevo: GuionResuelto | null) => {
      if (guionRecibido) avisosRef.current.alCambiarGuion?.(nuevo);
      guionRecibido = true;
      setGuion(nuevo);
    });
    socket.on('sala:estado', (nuevo: SalaDto) => {
      avisosRef.current.alCambiar?.(anterior, nuevo);
      anterior = nuevo;
      setEstado(nuevo);
      setDesfaseReloj(nuevo.ahora - Date.now());
    });
    socket.on('chat:historial', (lista: MensajeChatDto[]) => setMensajes(lista));
    socket.on('chat:mensaje', (mensaje: MensajeChatDto) => {
      setMensajes((previos) => (previos.some((m) => m.id === mensaje.id) ? previos : [...previos, mensaje]));
      avisosRef.current.alMensaje?.(mensaje);
    });
    socket.on('sala:susurro', (susurro: SusurroDto) => avisosRef.current.alSusurro?.(susurro));
    socket.on('sala:voz', ({ texto }: { texto: string }) => avisosRef.current.alVoz?.(texto));
    socket.on('connect', () => {
      expulsada = false;
      setConexion('conectada');
    });
    socket.on('sala:expulsado', (aviso?: { motivo?: string }) => {
      expulsada = true;
      anterior = null;
      setEstado(null);
      setConexion(aviso?.motivo === 'narrador' ? 'expulsadaPorNarrador' : 'expulsada');
    });
    socket.on('disconnect', () => {
      if (expulsada) return;
      setConexion('reconectando');
    });
    socket.on('connect_error', (err) => {
      if (err.message === 'SESION_CADUCADA') {
        notifySessionExpired();
        return;
      }
      if (err.message === 'NOMBRE_OCUPADO') {
        avisosRef.current.alNombreOcupado?.();
        return;
      }
      // Si el servidor rechazó la entrada no se reintenta; si es la red, sí.
      setConexion(socket.active ? 'reconectando' : 'error');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, nombre]);

  /**
   * Manda un mensaje de texto: `para` es «general», «visitantes» o el id de un
   * participante (en privado). El servidor dice si se puede.
   */
  const enviarMensaje = useCallback(
    (para: string, texto: string) =>
      new Promise<ResultadoAccion>((resolve) => {
        const socket = socketRef.current;
        if (!socket?.connected) {
          resolve({ ok: false, error: 'No hay conexión con la sala.' });
          return;
        }
        socket
          .timeout(5000)
          .emit('chat:enviar', { para, texto }, (err: Error | null, r: ResultadoAccion) =>
            resolve(err ? { ok: false, error: 'La sala no ha respondido. Inténtalo de nuevo.' } : r),
          );
      }),
    [],
  );

  /** Pide al servidor algo con respuesta (ack), con un tiempo máximo; nunca falla. */
  const pedirAlSocket = useCallback(
    <T extends { ok: true } | { ok: false; error: string }>(evento: string, datos?: unknown) =>
      new Promise<T>((resolve) => {
        const socket = socketRef.current;
        if (!socket?.connected) {
          resolve({ ok: false, error: 'No hay conexión con la sala.' } as T);
          return;
        }
        const responder = (err: Error | null, r: T) =>
          resolve(err ? ({ ok: false, error: 'La sala no ha respondido. Inténtalo de nuevo.' } as T) : r);
        if (datos === undefined) socket.timeout(8000).emit(evento, responder);
        else socket.timeout(8000).emit(evento, datos, responder);
      }),
    [],
  );

  /** El pase para el vídeo de la plaza («principal») o de una conversación (su id). */
  const pedirPaseVideo = useCallback(
    (sala: string) => pedirAlSocket<ResultadoAccion & Partial<{ url: string; token: string }>>('video:pase', { sala }) as Promise<PaseVideo>,
    [pedirAlSocket],
  );
  /**
   * Conversaciones privadas: invitar a alguien, pedir unirse a la suya, responder,
   * retirar la invitación o la petición, escuchar (visitantes y narradores), entrar
   * sin invitación (narradores) y salir.
   */
  const invitarAConversar = useCallback((con: string) => pedirAlSocket<ResultadoAccion>('conversacion:invitar', { con }), [pedirAlSocket]);
  const pedirUnirse = useCallback((con: string) => pedirAlSocket<ResultadoAccion>('conversacion:pedirUnirse', { con }), [pedirAlSocket]);
  const responderInvitacion = useCallback(
    (invitacion: string, aceptar: boolean) => pedirAlSocket<ResultadoAccion>('conversacion:responder', { invitacion, aceptar }),
    [pedirAlSocket],
  );
  const cancelarInvitacion = useCallback(
    (invitacion: string) => pedirAlSocket<ResultadoAccion>('conversacion:cancelar', { invitacion }),
    [pedirAlSocket],
  );
  const escucharConversacion = useCallback(
    (conversacion: string) => pedirAlSocket<ResultadoAccion>('conversacion:escuchar', { conversacion }),
    [pedirAlSocket],
  );
  const entrarConversacion = useCallback(
    (conversacion: string) => pedirAlSocket<ResultadoAccion>('conversacion:entrar', { conversacion }),
    [pedirAlSocket],
  );
  const salirConversacion = useCallback(() => pedirAlSocket<ResultadoAccion>('conversacion:salir', {}), [pedirAlSocket]);

  /** La bolsa (el narrador), por sus eventos: el servidor comprueba y la sala llega con el cambio. */
  const bolsa: AccionesBolsa = useMemo(
    () => ({
      meter: (personajeId) => pedirAlSocket<ResultadoAccion>('bolsa:meter', { personajeId }),
      cantidad: (personajeId, cantidad) => pedirAlSocket<ResultadoAccion>('bolsa:cantidad', { personajeId, cantidad }),
      vaciar: () => pedirAlSocket<ResultadoAccion>('bolsa:vaciar', {}),
      llenarAlAzar: () => pedirAlSocket<ResultadoBolsaAlAzar>('bolsa:llenarAlAzar', {}),
      aceptarReparto: (firma) => pedirAlSocket<ResultadoAccion>('bolsa:aceptarReparto', { firma }),
    }),
    [pedirAlSocket],
  );

  /** El gong y el reloj (el narrador), por sus eventos. */
  const reloj: AccionesReloj = useMemo(
    () => ({
      sonarGong: () => pedirAlSocket<ResultadoAccion>('reloj:sonarGong', {}),
      poner: (segundos, mensaje) => pedirAlSocket<ResultadoAccion>('reloj:poner', { segundos, mensaje }),
      terminar: () => pedirAlSocket<ResultadoAccion>('reloj:terminar', {}),
      quitar: () => pedirAlSocket<ResultadoAccion>('reloj:quitar', {}),
    }),
    [pedirAlSocket],
  );

  /** La revelación del grimorio al acabar (el narrador), por sus eventos. */
  const revelacion: AccionesRevelacion = useMemo(
    () => ({
      empezar: (ganador, causas, esbirros) => pedirAlSocket<ResultadoAccion>('revelacion:empezar', { ganador, causas, esbirros }),
      revelarFicha: (jugadorId) => pedirAlSocket<ResultadoAccion>('revelacion:revelarFicha', { jugadorId }),
      terminar: () => pedirAlSocket<ResultadoAccion>('revelacion:terminar', {}),
    }),
    [pedirAlSocket],
  );

  /** Los señalamientos (el narrador los pide; quien le toca, señala), por sus eventos. */
  const senalamiento: AccionesSenalamiento = useMemo(
    () => ({
      empezar: (peticion) => pedirAlSocket<ResultadoAccion>('senalamiento:empezar', peticion),
      lilmonsta: () => pedirAlSocket<ResultadoAccion>('senalamiento:lilmonsta', {}),
      terminar: () => pedirAlSocket<ResultadoAccion>('senalamiento:terminar', {}),
      senalar: (jugadorId) => pedirAlSocket<ResultadoAccion>('senalamiento:senalar', { jugadorId }),
    }),
    [pedirAlSocket],
  );

  /** Los faroles (los del demonio, que prepara el narrador, y los de cada jugador), por sus eventos. */
  const faroles: AccionesFaroles = useMemo(
    () => ({
      preparar: (posicion, personajeId) => pedirAlSocket<ResultadoAccion>('faroles:preparar', { posicion, personajeId }),
      poner: (posicion, personajeId) => pedirAlSocket<ResultadoAccion>('faroles:poner', { posicion, personajeId }),
      usar: (personajeId) => pedirAlSocket<ResultadoAccion>('faroles:usar', { personajeId }),
      copiar: (personajes) => pedirAlSocket<ResultadoAccion>('faroles:copiar', { personajes }),
    }),
    [pedirAlSocket],
  );

  /** El paso de las fases (el narrador), por sus eventos. */
  const fase: AccionesFase = useMemo(
    () => ({
      irANoche: () => pedirAlSocket<ResultadoAccion>('fase:noche', {}),
      amanecer: () => pedirAlSocket<ResultadoAccion>('fase:amanecer', {}),
      volverAtras: () => pedirAlSocket<ResultadoAccion>('fase:volverAtras', {}),
      deshacer: () => pedirAlSocket<ResultadoAccion>('fase:deshacer', {}),
      limpiarGrimorio: () => pedirAlSocket<ResultadoAccion>('fase:limpiarGrimorio', {}),
    }),
    [pedirAlSocket],
  );

  /** La noche: los despertares, el nuevo Imp y la estrella de cada fila, por sus eventos. */
  const noche: AccionesNoche = useMemo(
    () => ({
      despertar: (jugadorId) => pedirAlSocket<ResultadoAccion>('noche:despertar', { jugadorId }),
      enviar: (jugadorIds, envio) => pedirAlSocket<ResultadoAccion>('noche:enviar', { ...envio, jugadorIds }),
      despertarHabilidad: (personajeId) => pedirAlSocket<ResultadoAccion>('noche:despertarHabilidad', { personajeId }),
      resolverHabilidad: (personajeId, envio) => pedirAlSocket<ResultadoAccion>('noche:resolverHabilidad', { ...envio, personajeId }),
      nuevoImp: (jugadorId) => pedirAlSocket<ResultadoAccion>('noche:nuevoImp', { jugadorId }),
      recordatorio: (id, activo) => pedirAlSocket<ResultadoAccion>('noche:recordatorio', { id, activo }),
    }),
    [pedirAlSocket],
  );

  /** El día: las nominaciones, la votación, la calavera y la ejecución, por sus eventos. */
  const dia: AccionesDia = useMemo(
    () => ({
      nominar: (desde, hasta, comoAldeano) =>
        pedirAlSocket<ResultadoAccion>('dia:nominar', comoAldeano === undefined ? { desde, hasta } : { desde, hasta, comoAldeano }),
      cerrarNominacion: () => pedirAlSocket<ResultadoAccion>('dia:cerrarNominacion', {}),
      votosNecesarios: (votos) => pedirAlSocket<ResultadoAccion>('dia:votosNecesarios', { votos }),
      cuentaAtras: () => pedirAlSocket<ResultadoAccion>('dia:cuentaAtras', {}),
      reiniciarVotacion: () => pedirAlSocket<ResultadoAccion>('dia:reiniciarVotacion', {}),
      marcar: (jugadorId, marcado, cerrarNominacion) => pedirAlSocket<ResultadoAccion>('dia:marcar', { jugadorId, marcado, cerrarNominacion }),
      desmarcar: () => pedirAlSocket<ResultadoAccion>('dia:desmarcar', {}),
      ejecutar: (jugadorId) => pedirAlSocket<ResultadoAccion>('dia:ejecutar', { jugadorId }),
    }),
    [pedirAlSocket],
  );

  /** El narrador virtual: añadirlo, quitarlo y lo que le piden los jugadores de día, por sus eventos. */
  const narradorVirtual: AccionesNarradorVirtual = useMemo(
    () => ({
      guiones: () => pedirAlSocket<ResultadoGuionesNarrables>('narradorVirtual:guiones', {}),
      anadir: (opciones) => pedirAlSocket<ResultadoAccion>('narradorVirtual:anadir', opciones),
      quitar: () => pedirAlSocket<ResultadoAccion>('narradorVirtual:quitar', {}),
      turno: (turno, jugadorId) => pedirAlSocket<ResultadoAccion>(`narradorVirtual:${turno}`, jugadorId === undefined ? {} : { jugadorId }),
      declarar: (id, datos) => pedirAlSocket<ResultadoAccion>(`declarar:${id}`, datos),
      terminarReloj: () => pedirAlSocket<ResultadoAccion>('narradorVirtual:terminarReloj', {}),
    }),
    [pedirAlSocket],
  );

  /** La preparación de la partida (el narrador), por sus eventos. */
  const preparacion: AccionesPreparacion = useMemo(
    () => ({
      configurar: (cambios) => pedirAlSocket<ResultadoAccion>('preparacion:configurar', cambios),
      guion: (datos) => pedirAlSocket<ResultadoAccion>('preparacion:guion', datos),
      fondo: (cambio) => pedirAlSocket<ResultadoAccion>('preparacion:fondo', cambio),
      npc: (personajeId) => pedirAlSocket<ResultadoAccion>('preparacion:npc', { personajeId }),
      bootlegger: (reglas) => pedirAlSocket<ResultadoAccion>('preparacion:bootlegger', { reglas }),
      stormcatcher: (personajeId) => pedirAlSocket<ResultadoAccion>('preparacion:stormcatcher', { personajeId }),
      silencio: (activo) => pedirAlSocket<ResultadoAccion>('preparacion:silencio', { activo }),
      asignarPersonajes: () => pedirAlSocket<ResultadoAccion>('preparacion:asignarPersonajes', {}),
      entregarFichas: () => pedirAlSocket<ResultadoAccion>('preparacion:entregarFichas', {}),
    }),
    [pedirAlSocket],
  );

  /** Quién está en la sala y dónde: nombre, avatar, mano, asientos y papeles, por sus eventos. */
  const participantes: AccionesParticipantes = useMemo(
    () => ({
      cambiarNombre: (nombre) => pedirAlSocket<ResultadoAccion>('sala:cambiarNombre', { nombre }),
      cambiarAvatar: (avatar) => pedirAlSocket<ResultadoAccion>('sala:cambiarAvatar', { avatar }),
      subirAvatar: (imagen) => pedirAlSocket<ResultadoAccion>('sala:subirAvatar', { imagen }),
      sonido: (sinSonido) => pedirAlSocket<ResultadoAccion>('sala:sonido', { sinSonido }),
      estiloMano: (estilo) => pedirAlSocket<ResultadoAccion>('sala:estiloMano', { estilo }),
      elegirMano: (forma) => pedirAlSocket<ResultadoAccion>('sala:elegirMano', { forma }),
      levantarMano: (levantada) => pedirAlSocket<ResultadoAccion>('sala:levantarMano', { levantada }),
      levantarDosManos: () => pedirAlSocket<ResultadoAccion>('sala:levantarDosManos', {}),
      sentarse: (jugadorId) => pedirAlSocket<ResultadoAccion>('sala:sentarse', { jugadorId }),
      levantarse: () => pedirAlSocket<ResultadoAccion>('sala:levantarse', {}),
      solicitarGrimorio: () => pedirAlSocket<ResultadoAccion>('sala:solicitarGrimorio', {}),
      accesoGrimorio: (participanteId, conceder) => pedirAlSocket<ResultadoAccion>('sala:accesoGrimorio', { participanteId, conceder }),
      hacerseNarrador: () => pedirAlSocket<ResultadoAccion>('sala:hacerseNarrador', {}),
      dejarDeNarrar: () => pedirAlSocket<ResultadoAccion>('sala:dejarDeNarrar', {}),
      nombrarNarrador: (participanteId) => pedirAlSocket<ResultadoAccion>('sala:nombrarNarrador', { participanteId }),
      quitarNarrador: (participanteId) => pedirAlSocket<ResultadoAccion>('sala:quitarNarrador', { participanteId }),
      levantarJugador: (participanteId) => pedirAlSocket<ResultadoAccion>('sala:levantarJugador', { participanteId }),
      expulsar: (participanteId) => pedirAlSocket<ResultadoAccion>('sala:expulsar', { participanteId }),
      asientos: (cambio) => pedirAlSocket<ResultadoAccion>('sala:asientos', cambio),
    }),
    [pedirAlSocket],
  );

  /** El grimorio del narrador, por sus eventos. */
  const grimorio: AccionesGrimorio = useMemo(
    () => ({
      personaje: (jugadorId, personajeId) => pedirAlSocket<ResultadoAccion>('grimorio:personaje', { jugadorId, personajeId }),
      intercambiar: (desde, hasta) => pedirAlSocket<ResultadoAccion>('grimorio:intercambiar', { desde, hasta }),
      alineamiento: (jugadorId, alineamiento) => pedirAlSocket<ResultadoAccion>('grimorio:alineamiento', { jugadorId, alineamiento }),
      vida: (jugadorId, muerto) => pedirAlSocket<ResultadoAccion>('grimorio:vida', { jugadorId, muerto }),
      confirmarMuerte: (jugadorId) => pedirAlSocket<ResultadoAccion>('grimorio:confirmarMuerte', { jugadorId }),
      voto: (jugadorId, gastado) => pedirAlSocket<ResultadoAccion>('grimorio:voto', { jugadorId, gastado }),
      barquero: () => pedirAlSocket<ResultadoAccion>('grimorio:barquero', {}),
      recordatorio: (jugadorId, personajeId, indice) => pedirAlSocket<ResultadoAccion>('grimorio:recordatorio', { jugadorId, personajeId, indice }),
      recordatorioTexto: (jugadorId, texto, icono) => pedirAlSocket<ResultadoAccion>('grimorio:recordatorioTexto', { jugadorId, texto, icono }),
      quitarRecordatorio: (jugadorId, recordatorioId) => pedirAlSocket<ResultadoAccion>('grimorio:quitarRecordatorio', { jugadorId, recordatorioId }),
      nota: (jugadorId, texto) => pedirAlSocket<ResultadoAccion>('grimorio:nota', { jugadorId, texto }),
      borrarNota: (jugadorId) => pedirAlSocket<ResultadoAccion>('grimorio:borrarNota', { jugadorId }),
      enviar: (jugadorId, fichas, faroles) => pedirAlSocket<ResultadoAccion>('grimorio:enviar', { jugadorId, fichas, faroles }),
    }),
    [pedirAlSocket],
  );

  /** Vuelve a pedir los mensajes que se pueden leer (al cambiar de papel cambian). */
  const pedirHistorial = useCallback(() => {
    socketRef.current?.emit('chat:historial');
  }, []);

  /** Volver a entrar tras ser expulsada (expulsa a su vez a la otra ventana). */
  const reconectar = useCallback(() => {
    setConexion('conectando');
    socketRef.current?.connect();
  }, []);

  return {
    estado,
    guion,
    conexion,
    desfaseReloj,
    reconectar,
    mensajes,
    participantes,
    enviarMensaje,
    pedirHistorial,
    pedirPaseVideo,
    invitarAConversar,
    pedirUnirse,
    responderInvitacion,
    cancelarInvitacion,
    escucharConversacion,
    entrarConversacion,
    salirConversacion,
    bolsa,
    reloj,
    revelacion,
    senalamiento,
    faroles,
    fase,
    noche,
    dia,
    narradorVirtual,
    preparacion,
    grimorio,
  };
}

/** Un cambio en los asientos: añadir o quitar uno, mezclar o mover a alguien. */
export type CambioAsientos = { cambio: 'añadir' | 'quitar' | 'mezclar' } | { cambio: 'mover'; desde: string; hasta: string };

/** Quién está en la sala y dónde (ver useSala). */
export interface AccionesParticipantes {
  /** Su nombre en la sala (vacío: el de su cuenta). */
  cambiarNombre(nombre: string): Promise<ResultadoAccion>;
  /** Uno de los avatares de la sala o una imagen subida, o null: el de por defecto. */
  cambiarAvatar(avatar: string | null): Promise<ResultadoAccion>;
  /** Sube una imagen como avatar (data URL); contesta su ruta. */
  subirAvatar(imagen: string): Promise<ResultadoAccion>;
  sonido(sinSonido: boolean): Promise<ResultadoAccion>;
  estiloMano(estilo: string): Promise<ResultadoAccion>;
  elegirMano(forma: string): Promise<ResultadoAccion>;
  levantarMano(levantada: boolean): Promise<ResultadoAccion>;
  /** La Banshee: dos votos. */
  levantarDosManos(): Promise<ResultadoAccion>;
  sentarse(jugadorId: string): Promise<ResultadoAccion>;
  levantarse(): Promise<ResultadoAccion>;
  /** Un visitante pide ver el grimorio. */
  solicitarGrimorio(): Promise<ResultadoAccion>;
  /** El narrador responde a quien pide ver el grimorio. */
  accesoGrimorio(participanteId: string, conceder: boolean): Promise<ResultadoAccion>;
  hacerseNarrador(): Promise<ResultadoAccion>;
  dejarDeNarrar(): Promise<ResultadoAccion>;
  nombrarNarrador(participanteId: string): Promise<ResultadoAccion>;
  /** Quita el papel a otro narrador. */
  quitarNarrador(participanteId: string): Promise<ResultadoAccion>;
  /** Levanta a un jugador de su asiento. */
  levantarJugador(participanteId: string): Promise<ResultadoAccion>;
  /** Saca de la sala a un jugador o visitante. */
  expulsar(participanteId: string): Promise<ResultadoAccion>;
  asientos(cambio: CambioAsientos): Promise<ResultadoAccion>;
}

/** Lo que hace el narrador con el grimorio (ver useSala). */
export interface AccionesGrimorio {
  /** El personaje de una ficha (null: se lo quita). */
  personaje(jugadorId: string, personajeId: string | null): Promise<ResultadoAccion>;
  /** Con el Gardener: intercambia dos fichas. */
  intercambiar(desde: string, hasta: string): Promise<ResultadoAccion>;
  alineamiento(jugadorId: string, alineamiento: Alineamiento): Promise<ResultadoAccion>;
  /** Mata o revive (de noche, la muerte queda pendiente). */
  vida(jugadorId: string, muerto: boolean): Promise<ResultadoAccion>;
  /** Anuncia una muerte pendiente. */
  confirmarMuerte(jugadorId: string): Promise<ResultadoAccion>;
  /** Quita o devuelve el voto de un muerto. */
  voto(jugadorId: string, gastado: boolean): Promise<ResultadoAccion>;
  /** El Barquero: los muertos recuperan su voto. */
  barquero(): Promise<ResultadoAccion>;
  /** Uno de los recordatorios de un personaje del guion. */
  recordatorio(jugadorId: string, personajeId: string, indice: number): Promise<ResultadoAccion>;
  /** Un recordatorio con texto propio (y su icono, si lo lleva). */
  recordatorioTexto(jugadorId: string, texto: string, icono?: string | null): Promise<ResultadoAccion>;
  quitarRecordatorio(jugadorId: string, recordatorioId: string): Promise<ResultadoAccion>;
  nota(jugadorId: string, texto: string): Promise<ResultadoAccion>;
  borrarNota(jugadorId: string): Promise<ResultadoAccion>;
  /** Envía una copia del grimorio (el Espía, la Viuda) a quien se sienta en un asiento. */
  enviar(jugadorId: string, fichas: FichaEnviadaDto[], faroles: string[]): Promise<ResultadoAccion>;
}

/** Lo que hace el narrador al preparar la partida (ver useSala). */
export interface AccionesPreparacion {
  /** Los ajustes de la partida (Preferencias > Partida). */
  configurar(cambios: Partial<ConfiguracionDto>): Promise<ResultadoAccion>;
  /** Carga un guion: uno por defecto o uno importado de un JSON. */
  guion(datos: { predeterminado: string } | { json: string; archivo: string }): Promise<ResultadoAccion>;
  /** El fondo de la sala: el de por defecto, una imagen subida o una de la Biblioteca. */
  fondo(cambio: { predeterminado: true } | { imagen: string } | { biblioteca: string }): Promise<ResultadoAccion>;
  /** Pone o quita un NPC. */
  npc(personajeId: string): Promise<ResultadoAccion>;
  /** Las reglas del Bootlegger (null: las del guion). */
  bootlegger(reglas: string[] | null): Promise<ResultadoAccion>;
  /** El personaje bueno que nombra el Storm Catcher, o null. */
  stormcatcher(personajeId: string | null): Promise<ResultadoAccion>;
  silencio(activo: boolean): Promise<ResultadoAccion>;
  /** Reparte al azar los personajes de la bolsa. */
  asignarPersonajes(): Promise<ResultadoAccion>;
  /** Con el Gardener: entrega los personajes repartidos. */
  entregarFichas(): Promise<ResultadoAccion>;
}

/** Lo que un jugador pide al narrador virtual en su turno del día (nominar, con el nominado). */
export type TurnoVirtual = 'nominar' | 'defensa' | 'voto' | 'listo' | 'seguirNominando';

/** Lo que se hace con el narrador virtual (ver useSala). */
/** Los guiones que puede llevar el narrador virtual, con cuántos jugadores (ver GuionNarrable). */
export type ResultadoGuionesNarrables = { ok: true; valor: GuionNarrable[] } | { ok: false; error: string };

export interface AccionesNarradorVirtual {
  /** Los guiones que puede llevar: los que conoce enteros (predeterminados o el de la sala, GUION_DE_LA_SALA). */
  guiones(): Promise<ResultadoGuionesNarrables>;
  /** guion: el id de uno de los que puede llevar (ver guiones). */
  anadir(opciones: { narrador: string; guion: string; jugadores: number }): Promise<ResultadoAccion>;
  quitar(): Promise<ResultadoAccion>;
  turno(turno: TurnoVirtual, jugadorId?: string): Promise<ResultadoAccion>;
  /** Una declaración del día (el Artista, el Patoso…): lo que lleve, según cuál. */
  declarar(id: string, datos: unknown): Promise<ResultadoAccion>;
  /** Quien lo añadió termina su reloj (los privados, la puesta en común): suena el gong y sigue la partida. */
  terminarReloj(): Promise<ResultadoAccion>;
}

/** Lo que hace el narrador de día (ver useSala). */
export interface AccionesDia {
  /** Nomina; contesta (valor) «comoAldeano» si hay que preguntarlo, «ejecutado» o «final» con la Virgen. */
  nominar(desde: string, hasta: string, comoAldeano?: boolean): Promise<ResultadoAccion>;
  cerrarNominacion(): Promise<ResultadoAccion>;
  /** Los votos que hacen falta (null: los de por defecto). */
  votosNecesarios(votos: number | null): Promise<ResultadoAccion>;
  cuentaAtras(): Promise<ResultadoAccion>;
  reiniciarVotacion(): Promise<ResultadoAccion>;
  /** Pone o quita la calavera; desde la ficha no cierra la nominación (cerrarNominacion: false). */
  marcar(jugadorId: string, marcado: boolean, cerrarNominacion?: boolean): Promise<ResultadoAccion>;
  desmarcar(): Promise<ResultadoAccion>;
  /** Ejecuta a quien lleva la calavera; con dos vivos contesta «final». */
  ejecutar(jugadorId: string): Promise<ResultadoAccion>;
}

/** Lo que se hace de noche (ver useSala). */
export interface AccionesNoche {
  /** El narrador abre el despertar de un asiento. */
  despertar(jugadorId: string): Promise<ResultadoAccion>;
  /** Un mensaje en un despertar: el narrador, a esos asientos; el jugador, en el suyo (sin asientos). */
  enviar(jugadorIds: string[], envio: Envio): Promise<ResultadoAccion>;
  /** El despertar guiado de una fila del orden de noche. */
  despertarHabilidad(personajeId: string): Promise<ResultadoAccion>;
  /** El despertar guiado, revisado: lo que se manda al de esa fila. */
  resolverHabilidad(personajeId: string, envio: Envio): Promise<ResultadoAccion>;
  /** El Imp se ha elegido a sí mismo: el nuevo. */
  nuevoImp(jugadorId: string): Promise<ResultadoAccion>;
  /** Pone o quita la estrella de una fila del orden de noche. */
  recordatorio(id: string, activo: boolean): Promise<ResultadoAccion>;
}

/** Lo que hace el narrador con las fases (ver useSala). */
export interface AccionesFase {
  irANoche(): Promise<ResultadoAccion>;
  amanecer(): Promise<ResultadoAccion>;
  /** La máquina del tiempo: la partida como estaba justo antes del último cambio de fase. */
  volverAtras(): Promise<ResultadoAccion>;
  /** Deshace lo último que cambió la partida (contesta, en valor, qué paso era: ver SalaDto.deshacer). */
  deshacer(): Promise<ResultadoAccion>;
  /** Vuelve a la preparación, con las fichas como al principio. */
  limpiarGrimorio(): Promise<ResultadoAccion>;
}

/** Lo que se hace con los faroles (ver useSala). */
export interface AccionesFaroles {
  /** El narrador pone un personaje en una casilla de los faroles del demonio (null: la vacía). */
  preparar(posicion: number, personajeId: string | null): Promise<ResultadoAccion>;
  /** Un jugador se pone un farol en una de sus casillas (null: la vacía). */
  poner(posicion: number, personajeId: string | null): Promise<ResultadoAccion>;
  /** Un jugador dice qué farol usa (null: ninguno). */
  usar(personajeId: string | null): Promise<ResultadoAccion>;
  /** El jugador despierto copia los que le ha enseñado el narrador. */
  copiar(personajes: string[]): Promise<ResultadoAccion>;
}

/** Lo que se hace con los señalamientos (ver useSala). */
export interface AccionesSenalamiento {
  /** El narrador pide que se señale: quiénes señalan, a quiénes (listas vacías: todos), el mensaje y la cuenta atrás (null: sin ella). */
  empezar(peticion: { mensaje: string; segundos: number | null; senaladores: string[]; objetivos: string[] }): Promise<ResultadoAccion>;
  /** Lil' Monsta: los esbirros eligen quién lo cuida. */
  lilmonsta(): Promise<ResultadoAccion>;
  /** El narrador lo quita. */
  terminar(): Promise<ResultadoAccion>;
  /** Quien le toca señala a un asiento (null: deja de señalar). */
  senalar(jugadorId: string | null): Promise<ResultadoAccion>;
}

/** Lo que el narrador hace al revelar el grimorio (ver useSala). */
export interface AccionesRevelacion {
  /** Revela el grimorio: quién gana, lo que ha pasado (causas) y, de las de esbirro, qué asiento fue. */
  empezar(ganador: Alineamiento, causas: string[], esbirros: Record<string, string>): Promise<ResultadoAccion>;
  /** Revela la ficha de un asiento, para todos. */
  revelarFicha(jugadorId: string): Promise<ResultadoAccion>;
  /** Revela de una vez las que quedan. */
  terminar(): Promise<ResultadoAccion>;
}

/** Lo que el narrador hace con el gong y el reloj (ver useSala). */
export interface AccionesReloj {
  sonarGong(): Promise<ResultadoAccion>;
  /** Pone el reloj: una cuenta atrás para todos con su mensaje; al acabar suena el gong. */
  poner(segundos: number, mensaje: string): Promise<ResultadoAccion>;
  /** Lo acaba ya: suena el gong. */
  terminar(): Promise<ResultadoAccion>;
  /** Lo quita sin que suene. */
  quitar(): Promise<ResultadoAccion>;
}

/** Lo que el narrador hace con la bolsa (ver useSala). */
export interface AccionesBolsa {
  /** Mete un personaje en la bolsa, o lo saca si ya estaba. */
  meter(personajeId: string): Promise<ResultadoAccion>;
  /** Cuántas fichas de un personaje (0 lo saca). */
  cantidad(personajeId: string, cantidad: number): Promise<ResultadoAccion>;
  vaciar(): Promise<ResultadoAccion>;
  llenarAlAzar(): Promise<ResultadoBolsaAlAzar>;
  /** Da por bueno el reparto (su firma) aunque no cuadre, o deja de darlo (null). */
  aceptarReparto(firma: string | null): Promise<ResultadoAccion>;
}
