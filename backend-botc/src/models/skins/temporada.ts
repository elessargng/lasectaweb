import type { SkinDto } from '../../dto/skins/SkinDto';

/** Si la fecha «MM-DD» cae en la temporada (si desde > hasta, cruza el año). */
export function enTemporada(mesDia: string, { desde, hasta }: { desde: string; hasta: string }): boolean {
  return desde <= hasta ? mesDia >= desde && mesDia <= hasta : mesDia >= desde || mesDia <= hasta;
}

/** Los días que dura una temporada (para quedarse con la más concreta). */
function diasDe({ desde, hasta }: { desde: string; hasta: string }): number {
  const dia = (md: string) => Date.UTC(2001, Number(md.slice(0, 2)) - 1, Number(md.slice(3)));
  const d = (dia(hasta) - dia(desde)) / 86_400_000;
  return d >= 0 ? d : d + 365;
}

/**
 * La skin de temporada que toca ese día: de las publicadas con temporada que lo
 * incluye, la más concreta (la que dura menos) y, si empatan, la última cambiada.
 */
export function skinDeTemporada<T extends Pick<SkinDto, 'publicada' | 'definicion' | 'actualizadaEn'>>(skins: T[], hoy: Date): T | null {
  const mesDia = `${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const candidatas = skins.filter((s) => s.publicada && s.definicion.temporada && enTemporada(mesDia, s.definicion.temporada));
  candidatas.sort((a, b) => diasDe(a.definicion.temporada!) - diasDe(b.definicion.temporada!) || b.actualizadaEn.localeCompare(a.actualizadaEn));
  return candidatas[0] ?? null;
}
