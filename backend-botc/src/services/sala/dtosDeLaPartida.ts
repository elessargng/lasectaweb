import type { DespertarDto } from '../../dto/despertar/DespertarDto';
import type { HabilidadNocheDto } from '../../dto/despertar/HabilidadNocheDto';
import type { FichaEnviadaDto } from '../../dto/grimorio/FichaEnviadaDto';
import type { GrimorioEnviadoDto } from '../../dto/grimorio/GrimorioEnviadoDto';
import type { ConfiguracionDto } from '../../dto/partida/ConfiguracionDto';
import type { NominacionDto } from '../../dto/partida/NominacionDto';
import type { RelojDto } from '../../dto/partida/RelojDto';
import type { RevelacionDto } from '../../dto/partida/RevelacionDto';
import type { SenalamientoDto } from '../../dto/partida/SenalamientoDto';
import type { Ajustes } from '../../models/partida/Configuracion';
import type { HabilidadNoche } from '../../models/partida/DespertarGuiado';
import type { HiloDespertar } from '../../models/partida/Despertares';
import type { FichaEnviada, GrimorioEnviado } from '../../models/partida/Entregas';
import type { Nominacion, Votacion } from '../../models/partida/Nominaciones';
import type { Reloj } from '../../models/partida/RelojSala';
import type { EstadoRevelacion } from '../../models/partida/Revelacion';
import type { Senalamiento } from '../../models/partida/Senalamientos';
import { soloCampos } from './dtosDeLaSala';

export const configuracionDto = (a: Ajustes): ConfiguracionDto => ({
  ...soloCampos(a, ['grimorioJugadores', 'segundosPorFicha', 'mensajes', 'fondo', 'ocultarCamarasConversacion']),
  skin: a.skin ?? null,
});
export const relojDto = (r: Reloj): RelojDto => ({ inicio: r.inicio, fin: r.fin, mensaje: r.mensaje });
export const revelacionDto = (r: EstadoRevelacion): RevelacionDto => ({
  ganador: r.ganador,
  causas: [...r.causas],
  reveladas: [...r.reveladas],
  terminada: r.terminada,
});
export const senalamientoDto = (s: Senalamiento): SenalamientoDto => ({
  ...soloCampos(s, ['id', 'tipo', 'mensaje', 'publico', 'inicio', 'fin', 'congelado']),
  senaladores: [...s.senaladores],
  objetivos: [...s.objetivos],
  senales: { ...s.senales },
});

const votacionDto = (v: Votacion): NonNullable<NominacionDto['votacion']> => ({
  ...soloCampos(v, ['paso', 'votos', 'terminada']),
  orden: [...v.orden],
  resultados: { ...v.resultados },
  ...(v.valores && { valores: { ...v.valores } }),
});
/** Campo a campo: lo que la nominación guarda para sí (quién ha votado ya, por cuenta) no sale. */
export const nominacionDto = (n: Nominacion): NominacionDto => ({
  ...soloCampos(n, ['desde', 'hasta', 'cuentaAtrasFin', 'expulsion', 'votosNecesarios', 'votosNecesariosPorDefecto', 'privada']),
  votacion: n.votacion && votacionDto(n.votacion),
});

/**
 * La nominación como la ve quien no ve el grimorio en una votación secreta (Organ
 * Grinder): sin los votos que hacen falta ni el recuento; de lo que vota cada
 * asiento, solo lo suyo (cuánto vale su voto, no por dónde va el recuento).
 */
export const nominacionSecreta = (n: NominacionDto, miAsiento: string | null): NominacionDto => {
  const v = n.votacion;
  const mio = miAsiento && v && miAsiento in v.resultados ? v.resultados[miAsiento] : undefined;
  const resultados = !v || !miAsiento || mio === undefined ? {} : { [miAsiento]: mio === null ? null : (v.valores?.[miAsiento] ?? 1) };
  return { ...n, votosNecesarios: 0, votosNecesariosPorDefecto: 0, votacion: v && { ...v, votos: 0, valores: undefined, resultados } };
};

/** Sin quién lo jugaba al abrirlo (es para cerrar el despertar si cambia). */
export const despertarDto = (h: HiloDespertar): DespertarDto => ({ jugador: h.jugador, mensajes: h.mensajes.map((m) => ({ ...m })) });
const fichaEnviadaDto = (f: FichaEnviada): FichaEnviadaDto => ({
  ...soloCampos(f, ['jugadorId', 'personaje', 'alineamiento', 'muerto']),
  recordatorios: f.recordatorios.map((r) => ({ ...r })),
});
export const grimorioEnviadoDto = (g: GrimorioEnviado): GrimorioEnviadoDto => ({
  hora: g.hora,
  fichas: g.fichas.map(fichaEnviadaDto),
  faroles: [...g.faroles],
});
export const habilidadNocheDto = (h: HabilidadNoche): HabilidadNocheDto => ({
  ...soloCampos(h, ['personaje', 'jugador', 'estado']),
  jugadores: [...h.jugadores],
  avisos: h.avisos.map((a) => ({ ...a })),
  opciones: h.opciones.map((o) => ({ envio: { ...o.envio }, registros: o.registros.map((r) => ({ ...r })) })),
});
