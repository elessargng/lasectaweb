import type { CloseReason, LedgerKind, VoteChoice } from '../../../models/web/plaza/plaza';

/**
 * Una entrada de la cadena sellada. Cada entrada incluye la huella de la
 * anterior, de forma que el registro no se puede alterar sin romper los
 * eslabones posteriores.
 *
 * No incluye userId por diseño: el registro no guarda identidades.
 */
export interface LedgerEntryDto {
  id: string;
  proposalId: string;
  /** Posición en la cadena, empezando en 1 (la apertura). */
  sequence: number;
  kind: LedgerKind;
  /**
   * En 'voto', la opción elegida. En 'apertura' lleva "clase:modo" y en
   * 'cierre' el resultado ('aprobada' o 'rechazada'), para que ambos entren en
   * la huella.
   */
  choice?: VoteChoice;
  /** Solo en 'anulacion': id de la entrada de voto que queda sin efecto. */
  refId?: string;
  /** Solo en 'cierre': por qué se cerró. */
  closeReason?: CloseReason;
  /**
   * Solo en 'voto': marca que este voto sustituye a uno anulado del mismo
   * votante. Se registra al emitirlo porque desde la cadena no se puede
   * deducir —sin identidades, un voto posterior a una anulación puede ser
   * igualmente el primer voto de otra persona—. Permite cuadrar:
   *   votos vigentes = participantes - anulacionesSinRevoto
   */
  isRevote?: boolean;
  /**
   * Huella del token de urna derivado del sello. Es lo único que el servidor
   * guarda del sello: sirve para localizar el voto sin conocerlo.
   */
  urnaTokenHash?: string;
  /**
   * Solo en 'apertura': huella del contenido sometido a votación. Ancla el
   * enunciado de la propuesta a la cadena.
   */
  contentHash?: string;
  createdAt: Date;
  prevHash: string;
  hash: string;
}
