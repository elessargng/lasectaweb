import type { ApuntesGrimorioController } from '../sala/ApuntesGrimorioController';
import type { AspectoSalaController } from '../sala/AspectoSalaController';
import type { BolsaController } from '../sala/BolsaController';
import type { ChatController } from '../sala/ChatController';
import type { ConversacionesController } from '../sala/ConversacionesController';
import type { VideollamadaController } from '../sala/VideollamadaController';
import type { DiaController } from '../sala/DiaController';
import type { FaseController } from '../sala/FaseController';
import type { FarolController } from '../sala/FarolController';
import type { GrimorioController } from '../sala/GrimorioController';
import type { NarradoresController } from '../sala/NarradoresController';
import type { NarradorVirtualController } from '../sala/NarradorVirtualController';
import type { NocheController } from '../sala/NocheController';
import type { ParticipantesController } from '../sala/ParticipantesController';
import type { PerfilSalaController } from '../sala/PerfilSalaController';
import type { PreparacionController } from '../sala/PreparacionController';
import type { RelojController } from '../sala/RelojController';
import type { RevelacionController } from '../sala/RevelacionController';
import type { SenalamientoController } from '../sala/SenalamientoController';
import type { SalaController } from '../sala/SalaController';

/** Los controladores de la sala: el general y el de cada parte. */
export interface ControladoresSala {
  sala: SalaController;
  apuntes: ApuntesGrimorioController;
  aspecto: AspectoSalaController;
  bolsa: BolsaController;
  chat: ChatController;
  conversaciones: ConversacionesController;
  video: VideollamadaController;
  faroles: FarolController;
  dia: DiaController;
  fase: FaseController;
  grimorio: GrimorioController;
  narradores: NarradoresController;
  narradorVirtual: NarradorVirtualController;
  noche: NocheController;
  participantes: ParticipantesController;
  perfil: PerfilSalaController;
  preparacion: PreparacionController;
  reloj: RelojController;
  revelacion: RevelacionController;
  senalamiento: SenalamientoController;
}

/** Los eventos de cada parte de la sala, y el método de su controlador que los atiende. */
export const PETICIONES_PARTES = {
  bolsa: {
    'bolsa:meter': 'meter', 'bolsa:cantidad': 'cantidad', 'bolsa:vaciar': 'vaciar', 'bolsa:llenarAlAzar': 'llenarAlAzar',
    'bolsa:aceptarReparto': 'aceptarReparto',
  },
  chat: { 'chat:enviar': 'enviar' },
  conversaciones: {
    'conversacion:invitar': 'invitar', 'conversacion:pedirUnirse': 'pedirUnirse', 'conversacion:responder': 'responder',
    'conversacion:cancelar': 'cancelar', 'conversacion:entrar': 'entrar', 'conversacion:escuchar': 'escuchar', 'conversacion:salir': 'salir',
  },
  video: { 'video:pase': 'pase' },
  faroles: { 'faroles:preparar': 'preparar', 'faroles:poner': 'poner', 'faroles:usar': 'usar', 'faroles:copiar': 'copiar' },
  dia: {
    'dia:darPalabra': 'darPalabra', 'dia:nominar': 'nominar', 'dia:cerrarNominacion': 'cerrarNominacion',
    'dia:votosNecesarios': 'votosNecesarios', 'dia:cuentaAtras': 'cuentaAtras', 'dia:reiniciarVotacion': 'reiniciarVotacion',
    'dia:marcar': 'marcar', 'dia:desmarcar': 'desmarcar', 'dia:ejecutar': 'ejecutar',
  },
  fase: {
    'fase:noche': 'irANoche', 'fase:amanecer': 'amanecer', 'fase:volverAtras': 'volverAtras', 'fase:deshacer': 'deshacer',
    'fase:limpiarGrimorio': 'limpiarGrimorio',
  },
  apuntes: {
    'grimorio:recordatorio': 'recordatorio', 'grimorio:recordatorioTexto': 'recordatorioTexto',
    'grimorio:quitarRecordatorio': 'quitarRecordatorio', 'grimorio:nota': 'nota', 'grimorio:borrarNota': 'borrarNota',
  },
  grimorio: {
    'grimorio:personaje': 'personaje', 'grimorio:intercambiar': 'intercambiar', 'grimorio:alineamiento': 'alineamiento', 'grimorio:vida': 'vida',
    'grimorio:confirmarMuerte': 'confirmarMuerte', 'grimorio:voto': 'voto', 'grimorio:barquero': 'barquero', 'grimorio:enviar': 'enviar',
  },
  narradorVirtual: {
    'narradorVirtual:guiones': 'guiones', 'narradorVirtual:anadir': 'anadir', 'narradorVirtual:quitar': 'quitar',
    'narradorVirtual:nominar': 'nominar', 'narradorVirtual:defensa': 'defensa', 'narradorVirtual:voto': 'voto', 'narradorVirtual:listo': 'listo',
    'narradorVirtual:seguirNominando': 'seguirNominando', 'narradorVirtual:terminarReloj': 'terminarReloj',
  },
  noche: {
    'noche:despertar': 'despertar', 'noche:enviar': 'enviar', 'noche:despertarHabilidad': 'despertarHabilidad',
    'noche:resolverHabilidad': 'resolverHabilidad', 'noche:nuevoImp': 'nuevoImp', 'noche:recordatorio': 'recordatorio',
  },
  perfil: {
    'sala:cambiarNombre': 'cambiarNombre', 'sala:cambiarAvatar': 'cambiarAvatar', 'sala:subirAvatar': 'subirAvatar', 'sala:sonido': 'sonido',
    'sala:estiloMano': 'estiloMano', 'sala:elegirMano': 'elegirMano', 'sala:levantarMano': 'levantarMano',
    'sala:levantarDosManos': 'levantarDosManos',
  },
  participantes: {
    'sala:sentarse': 'sentarse', 'sala:levantarse': 'levantarse', 'sala:solicitarGrimorio': 'solicitarGrimorio',
    'sala:accesoGrimorio': 'accesoGrimorio', 'sala:levantarJugador': 'levantarJugador', 'sala:expulsar': 'expulsar', 'sala:asientos': 'asientos',
  },
  narradores: {
    'sala:hacerseNarrador': 'hacerseNarrador', 'sala:dejarDeNarrar': 'dejarDeNarrar', 'sala:nombrarNarrador': 'nombrarNarrador',
    'sala:quitarNarrador': 'quitarNarrador', 'sala:solicitarNarrador': 'solicitarNarrador', 'sala:responderNarrador': 'responderNarrador',
  },
  aspecto: { 'preparacion:fondo': 'fondo', 'preparacion:skin': 'skin' },
  preparacion: {
    'preparacion:configurar': 'configurar', 'preparacion:privados': 'privados', 'preparacion:guion': 'guion', 'preparacion:npc': 'npc',
    'preparacion:bootlegger': 'bootlegger', 'preparacion:stormcatcher': 'stormcatcher', 'preparacion:silencio': 'silencio',
    'preparacion:asignarPersonajes': 'asignarPersonajes', 'preparacion:entregarFichas': 'entregarFichas',
  },
  reloj: { 'reloj:sonarGong': 'sonarGong', 'reloj:poner': 'poner', 'reloj:terminar': 'terminar', 'reloj:quitar': 'quitar' },
  revelacion: { 'revelacion:empezar': 'empezar', 'revelacion:revelarFicha': 'revelarFicha', 'revelacion:terminar': 'terminar' },
  senalamiento: {
    'senalamiento:empezar': 'empezar', 'senalamiento:lilmonsta': 'lilmonsta', 'senalamiento:terminar': 'terminar',
    'senalamiento:senalar': 'senalar',
  },
} as const satisfies { [P in Exclude<keyof ControladoresSala, 'sala'>]: Record<string, keyof ControladoresSala[P]> };
