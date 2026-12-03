import { causaCuenta } from '../partida/causasFin';
import type { ConteoDto } from '../../../dto/botc/estadisticas/ConteoDto';
import type { PartidaJugadaDto } from '../../../dto/botc/estadisticas/PartidaJugadaDto';
import type { HistorialPartidaDto } from '../../../dto/botc/estadisticas/HistorialPartidaDto';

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
