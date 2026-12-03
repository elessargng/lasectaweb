import { computeVersionHash, GENESIS_HASH } from '../plaza/ledger';
import type { CodiceVersionDto } from '../../../dto/web/codice/CodiceVersionDto';
import type { ColaVersionesDto } from '../../../dto/web/codice/ColaVersionesDto';

type DatosVersion = Omit<CodiceVersionDto, 'version' | 'prevHash' | 'hash'>;

/**
 * La versión que sigue a la última de una norma (o la primera, si no tiene),
 * con su huella. Cada versión se encadena con la anterior: alterar un texto ya
 * publicado rompe la cadena de versiones.
 */
export function versionSiguiente(cola: ColaVersionesDto | undefined, datos: DatosVersion): CodiceVersionDto {
  const version = { ...datos, version: (cola?.version ?? 0) + 1, prevHash: cola?.hash ?? GENESIS_HASH };
  return { ...version, hash: computeVersionHash(version) };
}

/** Siguiente número libre dentro de una sección: tras '1.6', '1.7'. */
export function siguienteReferencia(numeroDeSeccion: number, referencias: string[]): string {
  let max = 0;
  for (const referencia of referencias) {
    const n = parseInt(String(referencia).split('.')[1] ?? '0', 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `${numeroDeSeccion}.${max + 1}`;
}

/** La posición de una norma dentro de su sección, sacada de su referencia: '1.7' va la 7. */
export function posicionDeReferencia(referencia: string): number {
  return parseInt(referencia.split('.')[1] ?? '0', 10);
}

/** Dos listas de condiciones son la misma si tienen las mismas, en el mismo orden. */
export function mismasCondiciones(a: string[] | undefined, b: string[] | undefined): boolean {
  return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
}

/**
 * La versión vigente es la que marca la norma, igual que en el Códice completo:
 * así La Plaza y el Códice nunca muestran textos distintos.
 */
export function versionVigente<V extends { id: string }>(norma: { currentVersionId?: string; versions: V[] }): V | undefined {
  return norma.versions.find((v) => v.id === norma.currentVersionId);
}
