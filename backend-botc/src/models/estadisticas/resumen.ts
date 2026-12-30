import { CAUSAS_CON_VICTORIA, causaCuenta } from '../partida/causasFin';
import type { ParticipacionPartidaDto } from '../../dto/estadisticas/ParticipacionPartidaDto';
import type { ResumenEstadisticasDto } from '../../dto/estadisticas/ResumenEstadisticasDto';
import { contar, ULTIMAS } from './estadisticas';

type Partidas = ParticipacionPartidaDto[];

const jugadasDe = (todas: Partidas): Partidas => todas.filter((p) => p.papel === 'jugador');
const rolesDe = (jugadas: Partidas) => contar(jugadas.flatMap((p) => p.roles));
/** Los logros que exigen ganar solo cuentan en las partidas ganadas (también las guardadas antes de exigirlo). */
const causasDe = (jugadas: Partidas) => contar(jugadas.flatMap((p) => p.causas.filter((c) => causaCuenta(c, p.gano))));

/** Los ids de los personajes que salen en el resumen de esas partidas (para leer sus datos). */
export function personajesDelResumen(todas: Partidas): string[] {
  const jugadas = jugadasDe(todas);
  return [...new Set([...rolesDe(jugadas).map((r) => r.id), ...causasDe(jugadas).map((c) => c.id), ...jugadas.flatMap((p) => p.roles)])];
}

/** Lo jugado y ganado acabando en ese bando. */
function enBando(jugadas: Partidas, bando: 'bueno' | 'malvado') {
  const suyas = jugadas.filter((p) => p.alineamientoFinal === bando);
  return { jugadas: suyas.length, ganadas: suyas.filter((p) => p.gano).length };
}

/** Por bando: cómo acabó, cómo empezó y cuántas veces cambió. */
function bandos(jugadas: Partidas): Pick<ResumenEstadisticasDto, 'porBando' | 'empezo' | 'cambiosDeBando'> {
  const empezo = (bando: 'bueno' | 'malvado') => jugadas.filter((p) => p.alineamientoInicial === bando).length;
  const cambia = (p: ParticipacionPartidaDto) => !!p.alineamientoInicial && !!p.alineamientoFinal && p.alineamientoInicial !== p.alineamientoFinal;
  return {
    porBando: { bueno: enBando(jugadas, 'bueno'), malvado: enBando(jugadas, 'malvado') },
    empezo: { bueno: empezo('bueno'), malvado: empezo('malvado') },
    cambiosDeBando: jugadas.filter(cambia).length,
  };
}

/** Lo que le pasó en la plaza: si llegó vivo, lo que nominó y votó, y las veces que le nominaron y ejecutaron. */
function enLaPlaza(jugadas: Partidas): Pick<ResumenEstadisticasDto, 'vivoAlFinal' | 'nominaciones' | 'nominado' | 'votos' | 'ejecutado'> {
  const suma = (campo: 'nominaciones' | 'nominado' | 'votos' | 'ejecutado') => jugadas.reduce((t, p) => t + p[campo], 0);
  return { vivoAlFinal: jugadas.filter((p) => p.vivo).length, nominaciones: suma('nominaciones'), nominado: suma('nominado'), votos: suma('votos'), ejecutado: suma('ejecutado') };
}

/** De quién es el resumen, y si sus estadísticas son públicas. */
export interface DeQuien {
  userId: string;
  usuario: Omit<ResumenEstadisticasDto['usuario'], 'userId'>;
  publicas: boolean;
}

/** El resumen de las partidas de alguien: lo jugado, ganado, por bando, sus roles, sus logros… */
export function resumenDe(de: DeQuien, todas: Partidas, personajes: ResumenEstadisticasDto['personajes']): ResumenEstadisticasDto {
  const jugadas = jugadasDe(todas);
  const cabecera = { usuario: { userId: de.userId, ...de.usuario }, publicas: de.publicas, jugadas: jugadas.length, ganadas: jugadas.filter((p) => p.gano).length };
  const contado = { roles: rolesDe(jugadas), causas: causasDe(jugadas), causasConVictoria: [...CAUSAS_CON_VICTORIA], guiones: contar(jugadas.map((p) => p.guion)) };
  const narradas = todas.filter((p) => p.papel === 'narrador').length;
  return { ...cabecera, ...bandos(jugadas), ...enLaPlaza(jugadas), narradas, ...contado, personajes, ultimas: todas.slice(0, ULTIMAS) };
}
