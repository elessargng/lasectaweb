import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalTargetDto } from '../../../dto/web/plaza/ProposalTargetDto';
import type { RuleWithHistoryDto } from '../../../dto/web/codice/RuleWithHistoryDto';
import type { CodiceRuleDto } from '../../../dto/web/codice/CodiceRuleDto';
import type { CodiceProblemDto } from '../../../dto/web/codice/CodiceProblemDto';
import type { VerificationResult } from '../plaza/plaza';
import type { TargetAction } from './codice';
import type { TextoNorma } from './fundacional';
import { mismasCondiciones } from './versiones';

/** Una votación que respalda un cambio del Códice, con lo necesario para comprobarla. */
export interface Respaldo {
  propuesta?: ProposalDto;
  objetivo: ProposalTargetDto;
  /** Su verificación, si existe y se aprobó (si no, no hace falta). */
  verificacion?: VerificationResult;
}

/** Un problema de una norma, y en qué versión. */
export interface ProblemaDeNorma {
  text: string;
  version?: number;
}

/** Las votaciones que respaldan algo de una norma: cada versión votada y su derogación. */
export function votacionesQueRespaldan(norma: RuleWithHistoryDto): string[] {
  if (norma.versions.length === 0) return [];
  return [...norma.versions.map((v) => v.proposalId), norma.repealedAt ? norma.repealedByProposalId : undefined].filter(
    (id): id is string => !!id
  );
}

/**
 * Anota esas votaciones entre las que ya respaldan algo del Códice. Devuelve true
 * si alguna ya estaba: una misma votación no puede respaldar dos cambios.
 */
export function anotarRespaldos(respaldadas: Set<string>, ids: string[]): boolean {
  let repetida = false;
  for (const id of ids) {
    if (respaldadas.has(id)) repetida = true;
    respaldadas.add(id);
  }
  return repetida;
}

/**
 * Comprobaciones comunes a toda votación que respalda un cambio del Códice: que
 * existe, que se aprobó y que su registro es íntegro; `propio` añade lo de cada
 * tipo de cambio.
 */
function problemaDelRespaldo(
  proposalId: string | undefined,
  respaldos: Map<string, Respaldo>,
  propio: (respaldo: Respaldo) => string | undefined
): string | undefined {
  if (!proposalId) return 'no hay ninguna votación que lo respalde';
  const respaldo = respaldos.get(proposalId);
  const propuesta = respaldo?.propuesta;
  if (!respaldo || !propuesta) return 'la votación que lo aprobó ya no existe';
  if (propuesta.status !== 'aprobada') return 'la votación que lo respalda no fue aprobada';
  if (!respaldo.verificacion?.ok) {
    return `la votación que lo respalda no supera la verificación (${respaldo.verificacion?.problem})`;
  }
  return propio(respaldo);
}

/**
 * Cruza cada versión de una norma con su ancla (la votación que la aprobó o, en
 * las fundacionales, el Códice original) y comprueba que la versión en vigor y la
 * derogación, si la hay, son las que corresponden.
 */
export function problemaDeAnclas(
  norma: RuleWithHistoryDto,
  datos: { repetida: boolean; fundacionales: Map<string, TextoNorma>; respaldos: Map<string, Respaldo> }
): ProblemaDeNorma | undefined {
  // El histórico viene de la más reciente a la más antigua.
  const versions = [...norma.versions].reverse();
  if (versions.length === 0) return { text: 'La norma no tiene ningún texto.' };
  if (datos.repetida) return { text: 'Una misma votación respalda más de un cambio del Códice.' };

  const latest = versions[versions.length - 1];
  if (norma.currentVersionId !== latest.id) {
    return { text: `La versión en vigor no es la última aprobada (la ${latest.version}).`, version: latest.version };
  }

  for (const version of versions) {
    if (version.origin === 'fundacional') {
      if (version.version !== 1) {
        return {
          text: `La versión ${version.version} figura como fundacional: solo la primera puede serlo.`,
          version: version.version
        };
      }
      const original = datos.fundacionales.get(norma.reference);
      if (!original) return { text: 'Figura como fundacional, pero no está en el Códice original.', version: 1 };
      if (original.body !== version.body || !mismasCondiciones(original.bullets, version.bullets)) {
        return { text: 'El texto fundacional no coincide con el del Códice original.', version: 1 };
      }
      continue;
    }

    if (version.origin !== 'votacion') {
      return { text: `La versión ${version.version} tiene un origen desconocido.`, version: version.version };
    }

    const expectedAction: TargetAction = version.version === 1 ? 'crear' : 'modificar';
    const problem = problemaDelRespaldo(version.proposalId, datos.respaldos, ({ objetivo, propuesta }) => {
      if (objetivo.targetAction !== expectedAction) {
        return `la votación no era para ${expectedAction === 'crear' ? 'crear esta norma' : 'modificarla'}`;
      }
      if (expectedAction === 'modificar' && objetivo.targetRuleId !== norma.id) return 'la votación modificaba otra norma';
      if (expectedAction === 'crear' && objetivo.proposedSectionId !== norma.sectionId) {
        return 'la norma no está en la sección que se votó';
      }
      if (propuesta?.finalHash !== version.proposalFinalHash) {
        return 'la huella de la votación no es la que se selló en la versión';
      }
      if (objetivo.proposedBody !== version.body || !mismasCondiciones(objetivo.proposedBullets, version.bullets)) {
        return 'el texto en vigor no es el que se votó';
      }
      return undefined;
    });
    if (problem) return { text: `Versión ${version.version}: ${problem}.`, version: version.version };
  }

  if (norma.repealedAt) {
    const problem = problemaDelRespaldo(norma.repealedByProposalId, datos.respaldos, ({ objetivo }) =>
      objetivo.targetAction !== 'derogar' || objetivo.targetRuleId !== norma.id
        ? 'la votación no era para derogar esta norma'
        : undefined
    );
    if (problem) return { text: `Derogación: ${problem}.` };
  }

  return undefined;
}

/**
 * Una votación aplicada que no ha dejado rastro en el Códice. Borrar la última
 * versión de una norma (o una derogación) no rompe ninguna cadena; solo se delata
 * porque la votación que la aprobó se queda sin respaldo.
 */
export function aplicadaSinRastro(
  proposalId: string,
  respaldo: { propuesta?: ProposalDto; objetivo: ProposalTargetDto },
  norma: CodiceRuleDto | undefined
): CodiceProblemDto {
  return {
    ruleId: respaldo.objetivo.targetRuleId ?? proposalId,
    reference: norma?.reference,
    ok: false,
    problem: `La votación "${respaldo.propuesta?.title ?? proposalId}" se aplicó al Códice, pero el cambio que aprobó (${respaldo.objetivo.targetAction}) ya no está.`,
    versionsChecked: 0
  };
}
