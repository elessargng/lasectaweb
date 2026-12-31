import { causaCuenta } from '../partida/causasFin';
import type { ConteoDto } from '../../dto/estadisticas/ConteoDto';
import type { PartidaJugadaDto } from '../../dto/estadisticas/PartidaJugadaDto';
import type { HistorialPartidaDto } from '../../dto/estadisticas/HistorialPartidaDto';
import type { PartidaGuardadaDto } from '../../dto/estadisticas/PartidaGuardadaDto';
import type { PartidasDeJugadorDto } from '../../dto/estadisticas/PartidasDeJugadorDto';
import type { JugadorPublicoDto } from '../../dto/estadisticas/JugadorPublicoDto';
import type { CuentaDto } from '../../dto/cuentas/CuentaDto';

/** Las últimas partidas que se enseñan en el resumen. */
export const ULTIMAS = 20;

/** Cuántas veces sale cada valor (un rol, una causa, un guion), de más a menos. */
export function contar(valores: (string | null)[]): ConteoDto[] {
  const n = new Map<string, number>();
  for (const v of valores) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n].map(([id, veces]) => ({ id, veces })).sort((a, b) => b.veces - a.veces || a.id.localeCompare(b.id));
}

/** A quién puede ver `quienMira` en esa partida: a todos si estuvo; si no, al dueño del historial y a quien tiene las estadísticas públicas. */
function visibilidad(p: PartidaJugadaDto, userId: string, quienMira: string | null): (id: string | null) => boolean {
  const estuvo = !!quienMira && p.participantes.some((x) => x.userId === quienMira);
  const publico = (id: string) => !!p.participantes.find((y) => y.userId === id)?.estadisticasPublicas;
  return (id) => estuvo || !id || id === userId || publico(id);
}

/** Lo suyo en esa partida, con los logros que le cuentan. */
function propiaDe(p: PartidaJugadaDto, userId: string): HistorialPartidaDto['propia'] {
  const propia = p.participantes.find((x) => x.userId === userId);
  return propia ? { ...propia, logros: propia.causas.filter((c) => causaCuenta(c, propia.gano)) } : null;
}

type Asiento = NonNullable<PartidaJugadaDto['mesa']>[number];
const asientoOculto = (a: Asiento) => ({ numero: a.numero, nombre: null, userId: null, personaje: null, ficha: null, alineamiento: null, muerto: a.muerto, oculto: true });

/**
 * Una partida del historial de `userId` como la ve `quienMira`. Quien estuvo en ella
 * (jugando o narrando) la ve entera: al final se revela el grimorio a todos. Si no
 * estuvo, de quienes tienen las estadísticas privadas no se dice nada (ni su nombre
 * ni su personaje: se cuentan aparte) y no se dan las nominaciones ni el diario (llevan nombres).
 */
export function verPartida(p: PartidaJugadaDto, userId: string, quienMira: string | null): HistorialPartidaDto {
  const visible = visibilidad(p, userId, quienMira);
  const otros = p.participantes.filter((x) => x.userId !== userId);
  const todoVisible = p.participantes.every((x) => visible(x.userId));
  const deOtros = { participantes: otros.filter((x) => visible(x.userId)), ocultos: otros.filter((x) => !visible(x.userId)).length };
  const mesa = p.mesa?.map((a) => (visible(a.userId) ? a : asientoOculto(a))) ?? null;
  const conNombres = { votaciones: todoVisible ? p.votaciones : null, diario: todoVisible ? p.diario : null };
  return { ...p, propia: propiaDe(p, userId), ...deOtros, mesa, ...conNombres };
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

/** Por nombre, sin distinguir mayúsculas. */
function porNombre(a: { username: string }, b: { username: string }): number {
  const [x, y] = [sinMayusculas(a.username), sinMayusculas(b.username)];
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Quienes tienen las estadísticas públicas y alguna partida, por nombre. */
export function jugadoresPublicos(jugadores: PartidasDeJugadorDto[], cuentas: Map<string, CuentaDto>): JugadorPublicoDto[] {
  const publicos = jugadores.flatMap(({ userId, partidas }) => {
    const c = cuentas.get(userId);
    return c?.estadisticasPublicas ? [{ userId, username: c.username, profilePicture: c.profilePicture, partidas }] : [];
  });
  return publicos.sort(porNombre);
}

/** Las estadísticas de alguien las ve siempre él; las de otro, solo si las tiene públicas. */
export function puedeVerEstadisticas(publicas: boolean, userId: string, quienMira: string | null): boolean {
  return publicas || quienMira === userId;
}
