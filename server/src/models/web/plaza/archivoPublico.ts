import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalTargetDto } from '../../../dto/web/plaza/ProposalTargetDto';
import type { LedgerEntryDto } from '../../../dto/web/plaza/LedgerEntryDto';
import { computeTally } from './ledger';

/** El registro solo se publica al cerrarse la votación. */
export function comprobarPublicable(propuesta: ProposalDto | undefined): asserts propuesta is ProposalDto {
  if (!propuesta) throw new Error('La propuesta no existe.');
  if (propuesta.status === 'abierta') {
    throw new Error('El registro se publica al cerrarse la votación.');
  }
}

/**
 * Archivo público de una votación cerrada: el registro completo y la lista de
 * votantes, en dos estructuras separadas.
 *
 * Van separadas a propósito. Publicar ambas permite cuadrar cifras; unirlas en
 * una sola estructura reintroduciría la relación persona-voto que el esquema
 * evita.
 */
export function archivoPublico(
  proposal: ProposalDto,
  target: ProposalTargetDto,
  registro: { entries: LedgerEntryDto[]; voters: string[] }
) {
  const { entries, voters } = registro;
  const counts = computeTally(entries);

  return {
    // El enunciado completo, para que el verificador independiente pueda
    // recalcular su huella y comprobar que nadie lo editó tras convocar.
    enunciado: {
      titulo: proposal.title,
      descripcion: proposal.description,
      clase: proposal.kind,
      modo: proposal.mode,
      accionCodice: target.targetAction ?? null,
      normaAfectada: target.targetRuleId ?? null,
      textoPropuesto: target.proposedBody ?? null,
      condicionesPropuestas: target.proposedBullets ?? [],
      seccionDestino: target.proposedSectionId ?? null
    },
    propuesta: {
      id: proposal.id,
      titulo: proposal.title,
      clase: proposal.kind,
      modo: proposal.mode,
      estado: proposal.status,
      convocada: proposal.createdAt.toISOString(),
      cerrada: proposal.closedAt?.toISOString(),
      motivoCierre: proposal.closeReason,
      huellaFinal: proposal.finalHash
    },
    recuento: {
      si: counts.si,
      no: counts.no,
      votosVigentes: counts.total,
      anulacionesSinRevoto: counts.anulacionesSinRevoto,
      participantes: voters.length
    },
    // El registro sellado. Sin identidades.
    registro: entries.map((e) => ({
      // El id es un UUID aleatorio sin relación con ningún usuario. Se publica
      // porque el verificador independiente lo necesita para recalcular la
      // huella y para emparejar las anulaciones con el voto al que se refieren.
      id: e.id,
      posicion: e.sequence,
      tipo: e.kind,
      opcion: e.choice ?? null,
      anula: e.refId ?? null,
      motivoCierre: e.closeReason ?? null,
      esRevoto: e.isRevote ? true : undefined,
      // El sello no se guarda: solo su huella. Se publica para que cada cual
      // pueda localizar su propio voto en el archivo derivándola de su sello.
      huellaSello: e.urnaTokenHash ?? null,
      // Solo en la apertura: huella del enunciado sometido a votación.
      huellaEnunciado: e.contentHash ?? null,
      fecha: e.createdAt.toISOString(),
      huellaAnterior: e.prevHash,
      huella: e.hash
    })),
    // La lista de votantes. Sin fechas ni opciones.
    votantes: voters
  };
}
