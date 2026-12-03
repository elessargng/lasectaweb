/**
 * El contrato con el cliente (views/dto, views/interfaces y views/tipos, cada tipo con
 * sus constantes; en el cliente, @dto, @interfaces y @tipos) no depende del dominio:
 * copia los tipos que viajan. Aquí el compilador comprueba que cada copia sigue
 * siendo igual al tipo del dominio: si uno cambia y el otro no, `tsc` falla en
 * esta lista. Los valores de las constantes los comprueba test/botc/contrato.test.ts.
 *
 * Lo que sale del servidor lo comprueban también las vistas (VistaPartida monta
 * los Dto con valores del dominio); esto cubre además lo que entra (EnvioDespertar,
 * PreguntaPartida) y lo que nadie monta a mano (el diario de las estadísticas).
 */
import type * as Chat from '../../models/botc/canalesChat';
import type * as Despertar from '../../models/botc/partida/despertar';
import type * as Diario from '../../models/botc/partida/diario';
import type * as RecordatorioDominio from '../../models/botc/partida/recordatorio';
import type * as AlineamientoDominio from '../../models/botc/partida/alineamiento';
import type * as Partida from '../../models/botc/partida/tiposPartida';
import type * as Pregunta from '../../models/botc/partida/preguntaPartida';
import type * as Narradores from '../../models/botc/narradorVirtual/narradores';
import type * as PersonaDominio from '../../models/botc/sala/persona';
import type { CANAL_GENERAL, CANAL_VISITANTES, PREFIJO_PRIVADO } from '../dto/botc/chat/MensajeChatDto';
import type { MensajesPrivados } from '../tipos/botc/MensajesPrivados';
import type { AdjuntoDespertar } from '../interfaces/botc/despertar/AdjuntoDespertar';
import type { DesenlaceDespertar } from '../interfaces/botc/despertar/DesenlaceDespertar';
import type { EleccionDespertar } from '../interfaces/botc/despertar/EleccionDespertar';
import type { MensajeDespertar } from '../interfaces/botc/despertar/MensajeDespertar';
import type { OpcionDespertar } from '../interfaces/botc/despertar/OpcionDespertar';
import type { AvisoHabilidad } from '../tipos/botc/despertar/AvisoHabilidad';
import type { EnvioDespertar } from '../tipos/botc/despertar/EnvioDespertar';
import type { EstadoHabilidad } from '../tipos/botc/despertar/EstadoHabilidad';
import type { FichaDespertar } from '../tipos/botc/despertar/FichaDespertar';
import type { Registro } from '../tipos/botc/despertar/Registro';
import type { TarjetaDespertar } from '../tipos/botc/despertar/TarjetaDespertar';
import type { AsientoDiario } from '../interfaces/botc/diario/AsientoDiario';
import type { FotoAsiento } from '../interfaces/botc/diario/FotoAsiento';
import type { CausaMuerte } from '../tipos/botc/diario/CausaMuerte';
import type { EntradaDiario } from '../tipos/botc/diario/EntradaDiario';
import type { HechoDiario } from '../tipos/botc/diario/HechoDiario';
import type { RECORDATORIO_TEXTO } from '../interfaces/botc/Recordatorio';
import type { Recordatorio } from '../interfaces/botc/Recordatorio';
import type { Alineamiento } from '../tipos/botc/Alineamiento';
import type { Distribucion } from '../interfaces/botc/partida/Distribucion';
import type { Fase } from '../interfaces/botc/partida/Fase';
import type { RegistroVotacion } from '../interfaces/botc/partida/RegistroVotacion';
import type { TurnoNominacion } from '../tipos/botc/TurnoNominacion';
import type { PreguntaPartida } from '../tipos/botc/preguntaPartida/PreguntaPartida';
import type { QuienPregunta } from '../tipos/botc/preguntaPartida/QuienPregunta';
import type { RespuestaPregunta } from '../tipos/botc/preguntaPartida/RespuestaPregunta';
import type { TipoPreguntable } from '../tipos/botc/preguntaPartida/TipoPreguntable';
import type { JUGADORES_NARRADOR_VIRTUAL } from '../dto/botc/NarradorVirtualDto';
import type { GUION_DE_LA_SALA } from '../interfaces/botc/GuionNarrable';
import type { NARRADORES_VIRTUALES } from '../tipos/botc/narradorVirtual/IdNarradorVirtual';
import type { GuionNarrable } from '../interfaces/botc/GuionNarrable';
import type { EtapaNarradorVirtual } from '../tipos/botc/narradorVirtual/EtapaNarradorVirtual';
import type { IdNarradorVirtual } from '../tipos/botc/narradorVirtual/IdNarradorVirtual';
import type { EstadoAccesoGrimorio } from '../tipos/botc/participante/EstadoAccesoGrimorio';
import type { FormaMano } from '../tipos/botc/participante/FormaMano';
import type { Persona } from '../tipos/botc/participante/Persona';
import type { Rol } from '../tipos/botc/participante/Rol';

/** true si A y B son el mismo tipo (ni más ni menos campos, ni campos distintos). */
type Igual<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Cierto<T extends true> = T;

export type ComprobacionesDelContrato = [
  // Chat
  Cierto<Igual<Chat.MensajesPrivados, MensajesPrivados>>,
  Cierto<Igual<typeof Chat.CANAL_GENERAL, typeof CANAL_GENERAL>>,
  Cierto<Igual<typeof Chat.CANAL_VISITANTES, typeof CANAL_VISITANTES>>,
  Cierto<Igual<typeof Chat.PREFIJO_PRIVADO, typeof PREFIJO_PRIVADO>>,
  // Despertares
  Cierto<Igual<Despertar.FichaDespertar, FichaDespertar>>,
  Cierto<Igual<Despertar.TarjetaDespertar, TarjetaDespertar>>,
  Cierto<Igual<Despertar.AdjuntoDespertar, AdjuntoDespertar>>,
  Cierto<Igual<Despertar.MensajeDespertar, MensajeDespertar>>,
  Cierto<Igual<Despertar.EnvioDespertar, EnvioDespertar>>,
  Cierto<Igual<Despertar.EleccionDespertar, EleccionDespertar>>,
  Cierto<Igual<Despertar.EstadoHabilidad, EstadoHabilidad>>,
  Cierto<Igual<Despertar.Registro, Registro>>,
  Cierto<Igual<Despertar.AvisoHabilidad, AvisoHabilidad>>,
  Cierto<Igual<Despertar.DesenlaceDespertar, DesenlaceDespertar>>,
  Cierto<Igual<Despertar.OpcionDespertar, OpcionDespertar>>,
  // Diario
  Cierto<Igual<Diario.AsientoDiario, AsientoDiario>>,
  Cierto<Igual<Diario.FotoAsiento, FotoAsiento>>,
  Cierto<Igual<Diario.CausaMuerte, CausaMuerte>>,
  Cierto<Igual<Diario.HechoDiario, HechoDiario>>,
  Cierto<Igual<Diario.EntradaDiario, EntradaDiario>>,
  // Grimorio y jugador
  Cierto<Igual<RecordatorioDominio.Recordatorio, Recordatorio>>,
  Cierto<Igual<typeof RecordatorioDominio.RECORDATORIO_TEXTO, typeof RECORDATORIO_TEXTO>>,
  Cierto<Igual<AlineamientoDominio.Alineamiento, Alineamiento>>,
  // Partida
  Cierto<Igual<Partida.Fase, Fase>>,
  Cierto<Igual<Partida.Distribucion, Distribucion>>,
  Cierto<Igual<Partida.RegistroVotacion, RegistroVotacion>>,
  Cierto<Igual<Partida.TurnoNominacion, TurnoNominacion>>,
  // Pregunta del Artista
  Cierto<Igual<Pregunta.RespuestaPregunta, RespuestaPregunta>>,
  Cierto<Igual<Pregunta.TipoPreguntable, TipoPreguntable>>,
  Cierto<Igual<Pregunta.QuienPregunta, QuienPregunta>>,
  Cierto<Igual<Pregunta.PreguntaPartida, PreguntaPartida>>,
  // Narrador virtual
  Cierto<Igual<typeof Narradores.NARRADORES_VIRTUALES, typeof NARRADORES_VIRTUALES>>,
  Cierto<Igual<typeof Narradores.JUGADORES_NARRADOR_VIRTUAL, typeof JUGADORES_NARRADOR_VIRTUAL>>,
  Cierto<Igual<typeof Narradores.GUION_DE_LA_SALA, typeof GUION_DE_LA_SALA>>,
  Cierto<Igual<Narradores.IdNarradorVirtual, IdNarradorVirtual>>,
  Cierto<Igual<Narradores.GuionNarrable, GuionNarrable>>,
  Cierto<Igual<Narradores.EtapaNarradorVirtual, EtapaNarradorVirtual>>,
  // Participantes
  Cierto<Igual<PersonaDominio.Rol, Rol>>,
  Cierto<Igual<PersonaDominio.FormaMano, FormaMano>>,
  Cierto<Igual<PersonaDominio.Persona, Persona>>,
  Cierto<Igual<PersonaDominio.EstadoAccesoGrimorio, EstadoAccesoGrimorio>>,
];
