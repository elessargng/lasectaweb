import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalTargetDto } from '../../../dto/web/plaza/ProposalTargetDto';
import type { CodiceRuleDto } from '../../../dto/web/codice/CodiceRuleDto';
import type { CodiceSectionDto } from '../../../dto/web/codice/CodiceSectionDto';

/**
 * Por qué una votación no se aplica al Códice, antes de verificarla: no todas
 * cambian las normas (un acuerdo puntual, por ejemplo una compra), una ya
 * aplicada no se aplica dos veces y solo se aplican las aprobadas.
 */
export function motivoParaNoAplicar(propuesta: ProposalDto, objetivo: ProposalTargetDto): string | null {
  if (!objetivo.targetAction) return 'Esta votación no modifica el Códice.';
  if (objetivo.appliedAt) return 'Ya se había aplicado.';
  if (propuesta.status !== 'aprobada') return 'La propuesta no fue aprobada.';
  return null;
}

/** La nota que acompaña a un cambio aprobado. */
export function notaDeCambio(propuesta: ProposalDto): string {
  return `Aprobado en la votación "${propuesta.title}".`;
}

/** Para crear una norma hace falta su texto y una sección que exista. */
export function problemaAlCrear(objetivo: ProposalTargetDto, seccion: CodiceSectionDto | undefined): string | null {
  if (!objetivo.proposedBody) return 'Falta el texto de la norma.';
  if (!objetivo.proposedSectionId) return 'Falta la sección de la norma.';
  if (!seccion) return 'La sección no existe.';
  return null;
}

/** Para modificar una norma hace falta su texto nuevo y una norma vigente. */
export function problemaAlModificar(objetivo: ProposalTargetDto, norma: CodiceRuleDto | undefined): string | null {
  if (!objetivo.proposedBody) return 'Falta el texto de la norma.';
  if (!objetivo.targetRuleId) return 'Falta la norma a modificar.';
  if (!norma) return 'La norma no existe.';
  if (norma.repealedAt) return 'La norma está derogada.';
  return null;
}

/**
 * Qué hacer con una derogación: derogar, nada (ya la derogó esta misma votación:
 * solo faltaba anotarlo) o nada porque no se puede.
 */
export function derogacion(
  objetivo: ProposalTargetDto,
  norma: CodiceRuleDto | undefined,
  proposalId: string
): { problema: string } | 'derogar' | 'hecha' {
  if (!objetivo.targetRuleId) return { problema: 'Falta la norma a derogar.' };
  if (!norma) return { problema: 'La norma no existe.' };
  if (!norma.repealedAt) return 'derogar';
  if (norma.repealedByProposalId !== proposalId) return { problema: 'La norma ya estaba derogada por otra votación.' };
  return 'hecha';
}
