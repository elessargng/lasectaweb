import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { CloseReason } from './plaza';

/**
 * Reglas de aprobación acordadas por la comunidad.
 *
 * Plazo ordinario (14 días): más votos positivos que negativos.
 * Vía rápida (antes de 14 días): al menos 15 positivos, como máximo 1 negativo,
 * y al menos 3 días desde la propuesta. Las tres condiciones a la vez.
 */
export const PLAZO_DIAS = 14;
export const VIA_RAPIDA_MIN_POSITIVOS = 15;
export const VIA_RAPIDA_MAX_NEGATIVOS = 1;
export const VIA_RAPIDA_MIN_DIAS = 3;

export const DIA_MS = 24 * 60 * 60 * 1000;

/** Los votos que deciden el cierre. */
export interface VotosDelCierre {
  si: number;
  no: number;
}

/** Cómo se cierra una votación. */
export interface Cierre {
  reason: CloseReason;
  approved: boolean;
}

/** El fin del plazo ordinario de una votación convocada en esa fecha. */
export function plazoDe(convocada: Date): Date {
  return new Date(convocada.getTime() + PLAZO_DIAS * DIA_MS);
}

/** Las tres condiciones de la vía rápida, a la vez. */
export function cumpleViaRapida(votos: VotosDelCierre, transcurridoMs: number): boolean {
  return (
    votos.si >= VIA_RAPIDA_MIN_POSITIVOS &&
    votos.no <= VIA_RAPIDA_MAX_NEGATIVOS &&
    transcurridoMs >= VIA_RAPIDA_MIN_DIAS * DIA_MS
  );
}

/** Al vencer el plazo, se aprueba si hay más positivos que negativos. */
export function aprobadaPorPlazo(votos: VotosDelCierre): boolean {
  return votos.si > votos.no;
}

/**
 * Un segundo voto negativo desactiva la vía rápida de forma permanente: la
 * propuesta ha demostrado que hay discusión y espera el plazo completo. Se marca
 * aunque después se anule, para que no se pueda jugar con los tiempos anulando y
 * revotando.
 */
export function bloqueaViaRapida(propuesta: ProposalDto, votos: VotosDelCierre): boolean {
  return !propuesta.fastTrackBlocked && votos.no > VIA_RAPIDA_MAX_NEGATIVOS;
}

/** Si la votación debe cerrarse ahora y cómo; null si sigue abierta. */
export function cierreQueToca(propuesta: ProposalDto, votos: VotosDelCierre, ahora: Date): Cierre | null {
  const transcurrido = ahora.getTime() - propuesta.createdAt.getTime();
  if (!propuesta.fastTrackBlocked && cumpleViaRapida(votos, transcurrido)) {
    return { reason: 'via_rapida', approved: true };
  }
  if (ahora >= propuesta.deadlineAt) {
    return { reason: 'plazo', approved: aprobadaPorPlazo(votos) };
  }
  return null;
}
