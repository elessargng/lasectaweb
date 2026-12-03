import crypto from 'crypto';
import { computeHash, computeProposalContentHash, GENESIS_HASH } from './ledger';
import type { CloseReason, VoteChoice } from './plaza';
import type { LedgerEntryDto } from '../../../dto/web/plaza/LedgerEntryDto';
import type { ColaCadenaDto } from '../../../dto/web/plaza/ColaCadenaDto';
import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalTargetDto } from '../../../dto/web/plaza/ProposalTargetDto';

/**
 * Cómo se sella cada entrada de la cadena de una votación (ledger.ts calcula
 * las huellas). El repositorio aplica estas reglas dentro de su transacción,
 * sobre el último eslabón que lee: así no sabe cómo se calcula una huella y la
 * escritura sigue siendo atómica.
 */

/** Antes de la apertura no hay nada: la cadena arranca de la huella génesis. */
const SIN_ENTRADAS: ColaCadenaDto = { sequence: 0, hash: GENESIS_HASH };

type DatosEntrada = Omit<LedgerEntryDto, 'sequence' | 'prevHash' | 'hash'>;

/** La entrada que sigue a la cola, con su huella. */
export function eslabon(cola: ColaCadenaDto, datos: DatosEntrada): LedgerEntryDto {
  const entrada = { ...datos, sequence: cola.sequence + 1, prevHash: cola.hash };
  return { ...entrada, hash: computeHash(entrada) };
}

/**
 * Huella del enunciado de una propuesta: su título, su descripción, su clase,
 * su modo y lo que cambia en el Códice. Se sella en la apertura, así que el
 * enunciado no se puede editar después de convocar sin que se note.
 */
export function huellaDelEnunciado(propuesta: ProposalDto, objetivo?: ProposalTargetDto): string {
  return computeProposalContentHash({
    title: propuesta.title,
    description: propuesta.description,
    kind: propuesta.kind,
    mode: propuesta.mode,
    targetAction: objetivo?.targetAction,
    targetRuleId: objetivo?.targetRuleId,
    proposedBody: objetivo?.proposedBody,
    proposedBullets: objetivo?.proposedBullets,
    proposedSectionId: objetivo?.proposedSectionId,
  });
}

/**
 * La apertura, primera entrada de la cadena. Ancla todo lo que se somete a
 * votación: el modo y la clase (viajan en `choice`, para meterlos en la huella
 * sin columnas que solo usaría esta entrada) y la huella del enunciado.
 */
export function apertura(propuesta: ProposalDto, objetivo?: ProposalTargetDto): LedgerEntryDto {
  return eslabon(SIN_ENTRADAS, {
    id: crypto.randomUUID(),
    proposalId: propuesta.id,
    kind: 'apertura',
    choice: `${propuesta.kind}:${propuesta.mode}` as VoteChoice,
    contentHash: huellaDelEnunciado(propuesta, objetivo),
    createdAt: propuesta.createdAt,
  });
}

/** Un voto. De su sello solo se guarda la huella del token de urna. */
export function entradaDeVoto(
  voto: { proposalId: string; choice: VoteChoice; isRevote: boolean; urnaTokenHash: string },
  createdAt: Date,
): (cola: ColaCadenaDto) => LedgerEntryDto {
  return (cola) => eslabon(cola, { id: crypto.randomUUID(), kind: 'voto', ...voto, createdAt });
}

/** La anulación de un voto, que lo deja sin efecto sin borrarlo. */
export function entradaDeAnulacion(proposalId: string, voteEntryId: string): (cola: ColaCadenaDto) => LedgerEntryDto {
  return (cola) =>
    eslabon(cola, { id: crypto.randomUUID(), proposalId, kind: 'anulacion', refId: voteEntryId, createdAt: new Date() });
}

/**
 * El cierre. El resultado viaja en `choice`, igual que el modo en la apertura:
 * así entra en la huella, y no basta un UPDATE para dar por aprobada una
 * votación rechazada. El motivo también se sella.
 */
export function entradaDeCierre(
  proposalId: string,
  cierre: { reason: CloseReason; approved: boolean },
): (cola: ColaCadenaDto) => LedgerEntryDto {
  return (cola) =>
    eslabon(cola, {
      id: crypto.randomUUID(),
      proposalId,
      kind: 'cierre',
      choice: (cierre.approved ? 'aprobada' : 'rechazada') as unknown as VoteChoice,
      closeReason: cierre.reason,
      createdAt: new Date(),
    });
}

/**
 * La fecha de participación se guarda truncada al día. Con la hora exacta, el
 * orden de participación podría correlacionarse con el de las entradas del
 * registro y se rompería el secreto del voto.
 */
export function diaDeParticipacion(fecha: Date): Date {
  const dia = new Date(fecha);
  dia.setUTCHours(0, 0, 0, 0);
  return dia;
}
