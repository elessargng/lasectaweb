import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalTargetDto } from '../../../dto/web/plaza/ProposalTargetDto';
import type { LedgerEntryDto } from '../../../dto/web/plaza/LedgerEntryDto';
import { huellaDelEnunciado } from './cadena';
import { aprobadaPorPlazo, cumpleViaRapida, DIA_MS, PLAZO_DIAS, type VotosDelCierre } from './cierre';

/**
 * Comprueba que el contenido de la propuesta sigue siendo el que se selló al
 * convocarla: se recalcula la huella del enunciado actual y se compara con la de
 * la apertura.
 *
 * Devuelve el problema si algo no cuadra, o undefined si todo está en orden.
 */
export function problemaDelEnunciado(
  entries: LedgerEntryDto[],
  propuesta: ProposalDto | undefined,
  objetivo: ProposalTargetDto | undefined
): string | undefined {
  const opening = entries.find((e) => e.kind === 'apertura');
  if (!opening?.contentHash) {
    return 'La votación no tiene sellado su enunciado.';
  }
  if (!propuesta) return 'La propuesta no existe.';

  if (huellaDelEnunciado(propuesta, objetivo) !== opening.contentHash) {
    return 'El enunciado de la votación ha cambiado desde que se convocó: el texto que se está votando no es el que se sometió a votación.';
  }
  return undefined;
}

/**
 * Comprueba que el resultado de la votación es el que se selló al cerrarla y que
 * ese resultado se sigue de los votos del registro y de las reglas de cierre.
 *
 * Sin esto, el estado sería una columna suelta: bastaría un UPDATE para dar por
 * aprobada una votación rechazada, y el Códice la aplicaría.
 */
export function problemaDelResultado(
  propuesta: ProposalDto | undefined,
  entries: LedgerEntryDto[],
  votos: VotosDelCierre
): string | undefined {
  if (!propuesta) return 'La propuesta no existe.';

  const opening = entries[0];
  const closings = entries.filter((e) => e.kind === 'cierre');
  const closing = closings[0];

  // El plazo se deriva de la apertura, que está sellada: no se puede acortar
  // para cerrar antes de tiempo.
  const expectedDeadline = new Date(opening.createdAt).getTime() + PLAZO_DIAS * DIA_MS;
  if (propuesta.deadlineAt.getTime() !== expectedDeadline) {
    return 'El plazo de la votación no es el que corresponde a su fecha de convocatoria.';
  }

  if (closings.length > 1) {
    return 'La votación tiene más de una entrada de cierre.';
  }

  if (propuesta.status === 'abierta') {
    if (closing) return 'La votación figura como abierta, pero el registro dice que se cerró.';
    return undefined;
  }

  if (!closing) {
    return `La votación figura como ${propuesta.status}, pero el registro no tiene entrada de cierre.`;
  }
  if (closing !== entries[entries.length - 1]) {
    return 'Hay entradas en el registro posteriores al cierre de la votación.';
  }
  if (propuesta.finalHash !== closing.hash) {
    return 'La huella final publicada no es la de la entrada de cierre.';
  }
  if (propuesta.closeReason !== closing.closeReason) {
    return 'El motivo de cierre publicado no es el que se selló en el registro.';
  }

  const sealedOutcome = closing.choice as unknown as string;
  if (sealedOutcome !== propuesta.status) {
    return `La votación figura como ${propuesta.status}, pero el resultado sellado al cerrarla es "${sealedOutcome ?? 'ninguno'}".`;
  }

  // El resultado sellado debe seguirse de los votos y de las reglas de cierre.
  const approved = sealedOutcome === 'aprobada';
  const elapsedMs = new Date(closing.createdAt).getTime() - new Date(opening.createdAt).getTime();

  if (closing.closeReason === 'via_rapida') {
    if (!approved || !cumpleViaRapida(votos, elapsedMs)) {
      return `El cierre por vía rápida no se sostiene con los votos del registro (${votos.si} a favor, ${votos.no} en contra).`;
    }
  } else if (closing.closeReason === 'plazo') {
    if (elapsedMs < PLAZO_DIAS * DIA_MS) {
      return 'La votación se cerró por plazo antes de que venciera.';
    }
    if (approved !== aprobadaPorPlazo(votos)) {
      return `El resultado sellado (${sealedOutcome}) no es el que dan los votos del registro (${votos.si} a favor, ${votos.no} en contra).`;
    }
  } else {
    return 'La entrada de cierre no tiene un motivo válido.';
  }

  return undefined;
}

/** Cuadre: votos vigentes = participantes - anulaciones sin revoto. */
export function problemaDelCuadre(
  votos: { total: number; anulacionesSinRevoto: number },
  participantes: number
): string | undefined {
  const esperados = participantes - votos.anulacionesSinRevoto;
  if (votos.total === esperados) return undefined;
  return (
    `El número de votos no cuadra con el de participantes: ` +
    `${votos.total} votos vigentes frente a ${esperados} esperados ` +
    `(${participantes} participantes menos ${votos.anulacionesSinRevoto} anulaciones sin revoto).`
  );
}
