/**
 * Tipos del Códice: las normas de La Secta, versionadas.
 *
 * Modelo: una norma (CodiceRuleDto) tiene identidad estable y numeración visible;
 * su contenido vive en versiones (CodiceVersionDto) que nunca se modifican. Cambiar
 * una norma añade una versión nueva y traslada la vigencia, de forma que el
 * histórico queda completo.
 *
 * Las normas anteriores a La Plaza tienen su primera versión marcada como
 * 'fundacional' y sin votación asociada: la votación solo es obligatoria para
 * las normas nuevas y las modificaciones.
 */

export type RuleKind = 'edicto' | 'acuerdo';

/**
 * De dónde viene una versión.
 * - 'fundacional': ya existía antes de La Plaza, no se votó.
 * - 'votacion': aprobada en una votación de La Plaza.
 */
export type VersionOrigin = 'fundacional' | 'votacion';

/** Qué pretende hacer una propuesta con el Códice. */
export type TargetAction = 'crear' | 'modificar' | 'derogar';
