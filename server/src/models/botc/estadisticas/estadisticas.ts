import { CAUSAS_CON_VICTORIA, causaCuenta } from '../partida/causasFin';
import type { ParticipacionPartidaDto } from '../../../dto/botc/estadisticas/ParticipacionPartidaDto';
import type { ResumenEstadisticasDto } from '../../../dto/botc/estadisticas/ResumenEstadisticasDto';
import type { ConteoDto } from '../../../dto/botc/estadisticas/ConteoDto';
import type { PartidaJugadaDto } from '../../../dto/botc/estadisticas/PartidaJugadaDto';
import type { HistorialPartidaDto } from '../../../dto/botc/estadisticas/HistorialPartidaDto';
import type { PartidaGuardadaDto } from '../../../dto/botc/estadisticas/PartidaGuardadaDto';
import type { PartidasDeJugadorDto } from '../../../dto/botc/estadisticas/PartidasDeJugadorDto';
import type { JugadorPublicoDto } from '../../../dto/botc/estadisticas/JugadorPublicoDto';
import type { CuentaDto } from '../../../dto/botc/cuentas/CuentaDto';

/** Las últimas partidas que se enseñan en el resumen. */
export const ULTIMAS = 20;

/** Cuántas veces sale cada valor (un rol, una causa, un guion), de más a menos. */
export function contar(valores: (string | null)[]): ConteoDto[] {
  const n = new Map<string, number>();
  for (const v of valores) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n].map(([id, veces]) => ({ id, veces })).sort((a, b) => b.veces - a.veces || a.id.localeCompare(b.id));
}

/**
 * Una partida del historial de `userId` como la ve `quienMira`. Quien estuvo en ella
 * (jugando o narrando) la ve entera: al final se revela el grimorio a todos. Si no
 * estuvo, de quienes tienen las estadísticas privadas no se dice nada (ni su nombre
 * ni su personaje: se cuentan aparte) y no se dan las nominaciones ni el diario (llevan nombres).
 */
export function verPartida(p: PartidaJugadaDto, userId: string, quienMira: string | null): HistorialPartidaDto {
  const estuvo = !!quienMira && p.participantes.some((x) => x.userId === quienMira);
  const publico = (id: string) => !!p.participantes.find((y) => y.userId === id)?.estadisticasPublicas;
  const visible = (id: string | null) => estuvo || !id || id === userId || publico(id);
  const otros = p.participantes.filter((x) => x.userId !== userId);
  const todoVisible = estuvo || p.participantes.every((x) => visible(x.userId));
  const propia = p.participantes.find((x) => x.userId === userId);
  return {
    ...p,
    propia: propia ? { ...propia, logros: propia.causas.filter((c) => causaCuenta(c, propia.gano)) } : null,
    participantes: otros.filter((x) => visible(x.userId)),
    ocultos: otros.filter((x) => !visible(x.userId)).length,
    mesa:
      p.mesa?.map((a) =>
        visible(a.userId)
          ? a
          : { numero: a.numero, nombre: null, userId: null, personaje: null, ficha: null, alineamiento: null, muerto: a.muerto, oculto: true },
      ) ?? null,
    votaciones: todoVisible ? p.votaciones : null,
    diario: todoVisible ? p.diario : null,
  };
}


/** Los ids de las cuentas de quienes estuvieron en esas partidas (para leerlas de la web). */
export function cuentasDePartidas(partidas: PartidaGuardadaDto[]): string[] {
  return [...new Set(partidas.flatMap((p) => p.participantes.map((x) => x.userId)))];
}

/** Una partida guardada con el nombre, el avatar y si son públicas las estadísticas de cada uno (quien ya no tiene cuenta no sale). */
export function conCuentas(p: PartidaGuardadaDto, cuentas: Map<string, CuentaDto>): PartidaJugadaDto {
  return {
    ...p,
    participantes: p.participantes.flatMap(({ userId, ...resto }) => {
      const c = cuentas.get(userId);
      return c ? [{ userId, username: c.username, profilePicture: c.profilePicture, estadisticasPublicas: c.estadisticasPublicas, ...resto }] : [];
    }),
  };
}

/** Las mayúsculas de la A a la Z, como minúsculas (como compara SQLite con NOCASE). */
const sinMayusculas = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());

/** Quienes tienen las estadísticas públicas y alguna partida, por nombre. */
export function jugadoresPublicos(jugadores: PartidasDeJugadorDto[], cuentas: Map<string, CuentaDto>): JugadorPublicoDto[] {
  return jugadores
    .flatMap(({ userId, partidas }) => {
      const c = cuentas.get(userId);
      return c?.estadisticasPublicas ? [{ userId, username: c.username, profilePicture: c.profilePicture, partidas }] : [];
    })
    .sort((a, b) => {
      const x = sinMayusculas(a.username);
      const y = sinMayusculas(b.username);
      return x < y ? -1 : x > y ? 1 : 0;
    });
}

/** Las estadísticas de alguien las ve siempre él; las de otro, solo si las tiene públicas. */
export function puedeVerEstadisticas(publicas: boolean, userId: string, quienMira: string | null): boolean {
  return publicas || quienMira === userId;
}

/** Los ids de los personajes que salen en el resumen de esas partidas (para leer sus datos). */
export function personajesDelResumen(todas: ParticipacionPartidaDto[]): string[] {
  const jugadas = todas.filter((p) => p.papel === 'jugador');
  const roles = contar(jugadas.flatMap((p) => p.roles));
  const causas = contar(jugadas.flatMap((p) => p.causas.filter((c) => causaCuenta(c, p.gano))));
  return [...new Set([...roles.map((r) => r.id), ...causas.map((c) => c.id), ...jugadas.flatMap((p) => p.roles)])];
}

/** El resumen de las partidas de alguien: lo jugado, ganado, por bando, sus roles, sus logros… */
export function resumenDe(
  userId: string,
  usuario: Omit<ResumenEstadisticasDto['usuario'], 'userId'>,
  publicas: boolean,
  todas: ParticipacionPartidaDto[],
  personajes: ResumenEstadisticasDto['personajes']
): ResumenEstadisticasDto {
  const jugadas = todas.filter((p) => p.papel === 'jugador');
  const en = (bando: 'bueno' | 'malvado') => jugadas.filter((p) => p.alineamientoFinal === bando);
  const roles = contar(jugadas.flatMap((p) => p.roles));
  // Los logros que exigen ganar solo cuentan en las partidas ganadas (también las guardadas antes de exigirlo)
  const causas = contar(jugadas.flatMap((p) => p.causas.filter((c) => causaCuenta(c, p.gano))));
  const suma = (campo: 'nominaciones' | 'nominado' | 'votos' | 'ejecutado') => jugadas.reduce((t, p) => t + p[campo], 0);

  return {
    usuario: { userId, ...usuario },
    publicas,
    jugadas: jugadas.length,
    ganadas: jugadas.filter((p) => p.gano).length,
    porBando: {
      bueno: { jugadas: en('bueno').length, ganadas: en('bueno').filter((p) => p.gano).length },
      malvado: { jugadas: en('malvado').length, ganadas: en('malvado').filter((p) => p.gano).length },
    },
    empezo: {
      bueno: jugadas.filter((p) => p.alineamientoInicial === 'bueno').length,
      malvado: jugadas.filter((p) => p.alineamientoInicial === 'malvado').length,
    },
    cambiosDeBando: jugadas.filter((p) => p.alineamientoInicial && p.alineamientoFinal && p.alineamientoInicial !== p.alineamientoFinal).length,
    vivoAlFinal: jugadas.filter((p) => p.vivo).length,
    nominaciones: suma('nominaciones'),
    nominado: suma('nominado'),
    votos: suma('votos'),
    ejecutado: suma('ejecutado'),
    narradas: todas.filter((p) => p.papel === 'narrador').length,
    roles,
    causas,
    causasConVictoria: [...CAUSAS_CON_VICTORIA],
    guiones: contar(jugadas.map((p) => p.guion)),
    personajes,
    ultimas: todas.slice(0, ULTIMAS),
  };
}
