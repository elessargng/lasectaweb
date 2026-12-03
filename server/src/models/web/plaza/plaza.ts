/**
 * Tipos de La Plaza: propuestas, votos y registro sellado.
 *
 * El diseño se apoya en dos principios que conviene tener presentes al tocar
 * este módulo:
 *
 *  1. El registro de votos (plaza_votes) NO contiene identidades. La relación
 *     entre una persona y su voto no se guarda en ninguna parte.
 *  2. La participación (plaza_participation) sí guarda identidades, pero solo
 *     para evitar votos duplicados y poder publicar la lista de votantes.
 *
 * Cruzar ambas tablas rompería el secreto del voto. No se hace en ningún sitio.
 */

/** Clase de propuesta: determina en qué registro queda el resultado. */
export type ProposalKind = 'edicto' | 'acuerdo';

/**
 * Modo de comprobación de sellos.
 * - 'normal': comprobar el sello no altera el voto.
 * - 'secreto': comprobar el sello anula el voto (se puede volver a votar).
 */
export type ProposalMode = 'normal' | 'secreto';

export type ProposalStatus = 'abierta' | 'aprobada' | 'rechazada';

/** Motivo por el que se cerró una votación. Entra en la huella del cierre. */
export type CloseReason = 'plazo' | 'via_rapida';

/** Opción de voto. Los umbrales se definen sobre positivos y negativos. */
export type VoteChoice = 'si' | 'no';

/** Tipo de entrada en la cadena sellada. */
export type LedgerKind = 'apertura' | 'voto' | 'anulacion' | 'cierre';

/** Recuento vigente de una propuesta, descontando anulaciones. */
export interface Tally {
  si: number;
  no: number;
  /** Votos vigentes (si + no). */
  total: number;
  /** Anulaciones que no fueron seguidas de un nuevo voto. */
  anulacionesSinRevoto: number;
  /** Personas que constan como participantes. */
  participantes: number;
}

/** Resultado de comprobar un sello. */
export interface ReceiptLookup {
  found: boolean;
  choice?: VoteChoice;
  sealedAt?: Date;
  /** true si esta consulta ha anulado el voto (solo en modo secreto). */
  annulled: boolean;
  /** true si la propuesta sigue abierta y por tanto se puede volver a votar. */
  canRevote: boolean;
}

/** Resultado de verificar la integridad de una cadena. */
export interface VerificationResult {
  ok: boolean;
  proposalId: string;
  entriesChecked: number;
  /** Descripción del primer problema encontrado, si hay alguno. */
  problem?: string;
  /** Posición de la entrada donde se rompe la cadena. */
  brokenAtSequence?: number;
  /** true si el número de votos no cuadra con el de participantes. */
  countMismatch?: boolean;
  /** true si el enunciado se ha editado después de convocar la votación. */
  contentTampered?: boolean;
  /** true si el estado o el resultado no son los que dicta el registro. */
  outcomeTampered?: boolean;
}
