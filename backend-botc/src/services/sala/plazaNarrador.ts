import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import type { Narrador } from '../../models/narradorVirtual/puertos';
import { ejecutarEnLaPartida, nominarEnLaPartida } from '../../models/sala/usos/dia';
import { remitenteDelDespertar } from '../../models/sala/usos/noche';
import { PERMISOS_DE_LA_SALA } from '../../models/sala/usos/todos';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import { cargarGuion } from './cargaGuion';
import type { ServicioGuiones } from './puertos';
import { UsosSala, type ResultadoUso } from './UsosSala';

/**
 * La plaza del narrador virtual (ver Narrador): hace lo que haría un narrador, por los
 * mismos casos de uso de la sala (UsosSala: con sus permisos, como un paso de la
 * historia de la partida y avisando del cambio), directamente sobre la sala y la
 * partida. Cada uso es el mismo que atiende el servicio de su parte (BolsaService,
 * DiaService…) cuando lo pide una persona.
 */

/** Lo que hace falta para montar la plaza: la sala de juego, cómo se avisa de que ha cambiado y sus guiones. */
export interface PiezasPlaza {
  juego: SalaDeJuego;
  alCambiar: () => void;
  guiones: ServicioGuiones;
}

/** Hace un caso de uso en nombre del narrador virtual. */
type Hacer = (uso: string, hacer: () => string | null | { valor: string }) => Promise<ResultadoUso>;

/** Lo que no contesta nada: se hace, y ya. */
const sinMas = (hacer: () => unknown) => () => {
  hacer();
  return null;
};

const dePlazaYReloj = ({ sala, partida }: SalaDeJuego, hacer: Hacer) => ({
  asientos: (cambio) => hacer('sala:asientos', () => sala.cambiarAsientos(cambio)),
  accesoGrimorio: (otroId, conceder) => hacer('sala:accesoGrimorio', () => partida.acceso.responder(otroId, conceder)),
  llenarBolsa: (personajes) => hacer('bolsa:llenar', () => partida.bolsa.llenar(personajes)),
  sonarGong: () => hacer('reloj:sonarGong', () => partida.reloj.sonarGong()),
  ponerReloj: (segundos, mensaje) => hacer('reloj:poner', () => partida.reloj.ponerReloj(segundos, mensaje)),
  terminarReloj: () => hacer('reloj:terminar', sinMas(() => partida.reloj.terminarReloj())),
  prepararFarol: (posicion, personajeId) => hacer('faroles:preparar', () => partida.faroles.ponerFarol(posicion, personajeId)),
}) satisfies Partial<Narrador>;

const deFasesYFinal = ({ partida }: SalaDeJuego, hacer: Hacer) => ({
  irANoche: () => hacer('fase:noche', sinMas(() => partida.ciclo.irANoche())),
  amanecer: () => hacer('fase:amanecer', sinMas(() => partida.ciclo.amanecer())),
  limpiarGrimorio: () => hacer('fase:limpiarGrimorio', sinMas(() => partida.reinicio.limpiarGrimorio())),
  revelarGrimorio: (ganador, causas) => hacer('revelacion:empezar', () => partida.final.revelar(ganador, causas, {})),
  revelarFicha: (jugadorId) => hacer('revelacion:revelarFicha', () => partida.revelacion.revelarFicha(jugadorId)),
  empezarSenalamiento: (peticion) => hacer('senalamiento:empezar', () => partida.senales.empezar(peticion)),
  terminarSenalamiento: () => hacer('senalamiento:terminar', sinMas(() => partida.senalamientos.terminar())),
}) satisfies Partial<Narrador>;

const deNoche = ({ sala, partida }: SalaDeJuego, hacer: Hacer, yoId: string) => ({
  despertar: (jugadorId) => hacer('noche:despertar', () => partida.despertares.despertar(jugadorId)),
  enviarDespertar: (jugadorId, mensaje) =>
    hacer('noche:enviar', () => partida.mensajes.enviar(remitenteDelDespertar(sala.participantes.buscar(yoId)!, [jugadorId]), mensaje)),
  despertarHabilidad: (personajeId) => hacer('noche:despertarHabilidad', () => partida.guiado.despertar(personajeId)),
  resolverHabilidad: (personajeId, mensaje) => hacer('noche:resolverHabilidad', () => partida.mensajes.resolverHabilidad(personajeId, mensaje)),
  nuevoImp: (jugadorId) => hacer('noche:nuevoImp', () => partida.mensajes.elegirNuevoImp(jugadorId)),
}) satisfies Partial<Narrador>;

const deDia = ({ partida }: SalaDeJuego, hacer: Hacer) => ({
  darPalabra: (participanteId) => hacer('dia:darPalabra', () => partida.juicio.darPalabra(participanteId)),
  nominar: (desde, hasta, comoAldeano) => hacer('dia:nominar', () => nominarEnLaPartida(partida, [desde, hasta], comoAldeano)),
  cuentaAtras: () => hacer('dia:cuentaAtras', sinMas(() => partida.nominaciones.votacion.iniciarCuentaAtras(Date.now()))),
  marcar: (jugadorId, marcado) => hacer('dia:marcar', () => partida.juicio.marcar(jugadorId, marcado, true)),
  desmarcar: () => hacer('dia:desmarcar', sinMas(() => partida.juicio.desmarcar())),
  cerrarNominacion: () => hacer('dia:cerrarNominacion', sinMas(() => partida.nominaciones.cerrarNominacion())),
  ejecutar: (jugadorId) => hacer('dia:ejecutar', () => ejecutarEnLaPartida(partida, jugadorId)),
}) satisfies Partial<Narrador>;

const dePreparacion = ({ partida }: SalaDeJuego, hacer: Hacer) => ({
  configurar: (cambios) => hacer('preparacion:configurar', () => partida.preparativos.configurar(cambios)),
  privados: (abiertos) => hacer('preparacion:privados', sinMas(() => partida.configuracion.permitirPrivados(abiertos))),
  asignarPersonajes: () => hacer('preparacion:asignarPersonajes', () => partida.preparativos.repartirPersonajes()),
}) satisfies Partial<Narrador>;

const deGrimorio = ({ partida: { grimorio } }: SalaDeJuego, hacer: Hacer) => ({
  cambiarPersonaje: (jugadorId, personajeId) => hacer('grimorio:personaje', () => grimorio.fichas.elegirPersonaje(jugadorId, personajeId)),
  cambiarVida: (jugadorId, muerto, causa) => hacer('grimorio:vida', () => grimorio.vidas.elegirVida(jugadorId, muerto, causa)),
  confirmarMuerte: (jugadorId) => hacer('grimorio:confirmarMuerte', () => grimorio.vidas.anunciarMuerte(jugadorId)),
  ponerRecordatorio: (jugadorId, personajeId, indice) => hacer('grimorio:recordatorio', () => grimorio.recordatorios.elegirRecordatorio(jugadorId, personajeId, indice)),
  quitarRecordatorio: (jugadorId, recordatorioId) => hacer('grimorio:quitarRecordatorio', sinMas(() => grimorio.recordatorios.quitarRecordatorio(jugadorId, recordatorioId))),
}) satisfies Partial<Narrador>;

/** Carga uno de los guiones por defecto (tarda: lo que cambia, ya sin esperar, es un paso de la historia). */
const deGuion = ({ juego, guiones }: PiezasPlaza, usos: UsosSala<string>, yoId: string) => ({
  cambiarGuion: (predeterminado) => {
    const poner = (guion: GuionResueltoDto) => usos.paso(yoId, 'preparacion:guion', () => juego.partida.preparativos.cambiarGuion(guion));
    return usos.hacerAsincrono(yoId, 'preparacion:guion', () => cargarGuion(guiones, { predeterminado }, poner));
  },
}) satisfies Partial<Narrador>;

/** La plaza de cada narrador virtual de esa sala: la de su participante. */
export function plazaDelNarrador(piezas: PiezasPlaza): (participanteId: string) => Narrador {
  const { juego } = piezas;
  const usos = new UsosSala<string>(juego, PERMISOS_DE_LA_SALA, piezas.alCambiar);
  return (yoId) => {
    const hacer: Hacer = async (uso, accion) => usos.hacer(yoId, uso, accion);
    const enPartida = { ...deFasesYFinal(juego, hacer), ...deNoche(juego, hacer, yoId), ...deDia(juego, hacer), ...deGrimorio(juego, hacer) };
    return { ...dePlazaYReloj(juego, hacer), ...dePreparacion(juego, hacer), ...deGuion(piezas, usos, yoId), ...enPartida };
  };
}
