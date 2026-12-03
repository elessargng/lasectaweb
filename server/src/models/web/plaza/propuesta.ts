import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ConvocatoriaDto } from '../../../dto/web/plaza/ConvocatoriaDto';
import type { VotoEnUrnaDto } from '../../../dto/web/plaza/VotoEnUrnaDto';
import type { ReceiptLookup, VoteChoice } from './plaza';
import { plazoDe } from './cierre';

/**
 * Comprueba que una convocatoria tiene sentido. Cualquier persona registrada
 * puede convocar: La Plaza es horizontal y no hay ningún rol con permiso especial
 * para proponer.
 */
export function comprobarConvocatoria(datos: ConvocatoriaDto): void {
  if (!datos.title?.trim()) throw new Error('La propuesta necesita un título.');
  if (datos.kind !== 'edicto' && datos.kind !== 'acuerdo') {
    throw new Error('La clase de propuesta debe ser edicto o acuerdo.');
  }
  if (datos.mode !== 'normal' && datos.mode !== 'secreto') {
    throw new Error('El modo debe ser normal o secreto.');
  }

  // La clase y el efecto sobre el Códice no son independientes: un acuerdo es
  // una decisión puntual que no toca las normas, y un edicto existe
  // precisamente para cambiarlas. Cualquier otra combinación es incoherente y
  // se rechaza aquí, no solo en la interfaz.
  const target = datos.target;

  if (datos.kind === 'acuerdo' && target?.targetAction) {
    throw new Error(
      'Un acuerdo puntual no modifica el Códice. Si quieres cambiar una norma, propón un edicto.'
    );
  }

  if (datos.kind === 'edicto' && !target?.targetAction) {
    throw new Error(
      'Un edicto tiene que crear, modificar o derogar una norma del Códice. Si tu propuesta no cambia ninguna norma, es un acuerdo puntual.'
    );
  }

  // Una propuesta que modifica o deroga necesita saber sobre qué norma actúa;
  // una que crea, en qué sección va y con qué texto.
  if (target?.targetAction) {
    const needsRule = target.targetAction === 'modificar' || target.targetAction === 'derogar';
    if (needsRule && !target.targetRuleId) {
      throw new Error('Indica qué norma del Códice quieres cambiar.');
    }
    if (target.targetAction !== 'derogar' && !target.proposedBody?.trim()) {
      throw new Error('Escribe el texto que propones para la norma.');
    }
    if (target.targetAction === 'crear' && !target.proposedSectionId) {
      throw new Error('Indica en qué sección del Códice debe ir la norma nueva.');
    }
  }
}

/** La propuesta recién convocada: abierta, con su plazo ordinario y la vía rápida libre. */
export function nuevaPropuesta(datos: ConvocatoriaDto, id: string, convocada: Date): ProposalDto {
  return {
    id,
    authorId: datos.authorId,
    title: datos.title.trim(),
    description: datos.description?.trim() ?? '',
    kind: datos.kind,
    mode: datos.mode,
    status: 'abierta',
    createdAt: convocada,
    deadlineAt: plazoDe(convocada),
    fastTrackBlocked: false
  };
}

/**
 * Un voto es sí o no y lleva el sello generado por el navegador de quien vota.
 * El sello es obligatorio: el servidor no puede generarlo en su lugar, porque
 * entonces conocería la credencial que permite localizar y anular ese voto.
 */
export function comprobarVoto(choice: VoteChoice, seal: string): void {
  if (choice !== 'si' && choice !== 'no') {
    throw new Error('El voto debe ser sí o no.');
  }
  if (!seal?.trim()) {
    throw new Error('Falta el sello del voto. Prueba a recargar la página.');
  }
}

/** Lo que pasa al comprobar un sello: qué se contesta y qué voto se anula (si alguno). */
export interface ComprobacionDeSello {
  recibo: ReceiptLookup;
  /** El voto que hay que anular, o null. */
  anular: string | null;
}

/**
 * Al comprobar un sello, en modo secreto y con la votación abierta, el voto se
 * destruye para que se pueda volver a votar. Un voto ya anulado no se vuelve a
 * anular: se informa de su estado. Con la votación cerrada, comprobar no destruye
 * nada: el resultado es definitivo y anular solo restaría un voto ya contado.
 */
export function comprobacionDeSello(propuesta: ProposalDto, voto: VotoEnUrnaDto | undefined): ComprobacionDeSello {
  if (!voto || voto.entry.kind !== 'voto') {
    return { recibo: { found: false, annulled: false, canRevote: false }, anular: null };
  }

  const abierta = propuesta.status === 'abierta';
  const encontrado = { found: true, choice: voto.entry.choice, sealedAt: voto.entry.createdAt };

  if (voto.annulled) {
    return { recibo: { ...encontrado, annulled: true, canRevote: abierta }, anular: null };
  }

  const anula = propuesta.mode === 'secreto' && abierta;
  return {
    recibo: { ...encontrado, annulled: anula, canRevote: anula },
    anular: anula ? voto.entry.id : null
  };
}
