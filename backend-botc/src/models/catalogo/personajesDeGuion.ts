import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import { ESPECIAL_REPETIBLE } from './Personaje';
import type { PersonajeDeGuion } from './PersonajeDeGuion';
import type { PersonajePropio } from './PersonajePropio';

/** Un personaje de un guion y cuándo despierta cada noche (null: no despierta). */
export type ConOrden = { personaje: PersonajeDeGuion; orden: { primera: number | null; otras: number | null } };

/** El catálogo guarda los recordatorios separados por comas («Townsfolk,Wrong»). */
export const listaRecordatorios = (texto: string | null): string[] =>
  (texto ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

/** El que trae el guion y no está en el catálogo. */
function desconocido(id: string): PersonajeDeGuion {
  const sinNada = { icono: null, iconoBueno: null, iconoMalvado: null, recordatorioPrimeraNoche: null, recordatorioOtrasNoches: null };
  return { id, nombre: id, tipo: 'desconocido', habilidad: 'No se ha encontrado este personaje.', ...sinNada, recordatorios: [], preparacion: false, repetible: false, conocido: false };
}

/** Un personaje conocido, con sus recordatorios y si puede ir repetido (cada uno los guarda a su manera). */
function conocido(p: PersonajeDto | PersonajePropio, suyo: Pick<PersonajeDeGuion, 'recordatorios' | 'repetible'>): ConOrden {
  const iconos = { icono: p.icono, iconoBueno: p.iconoBueno, iconoMalvado: p.iconoMalvado };
  const deNoche = { recordatorioPrimeraNoche: p.primeraNoche.recordatorio, recordatorioOtrasNoches: p.otrasNoches.recordatorio };
  const datos = { id: p.id, nombre: p.nombre, tipo: p.tipo, habilidad: p.habilidad, ...iconos, ...deNoche };
  return {
    personaje: { ...datos, recordatorios: suyo.recordatorios, preparacion: p.preparacion, repetible: suyo.repetible, conocido: true },
    orden: { primera: p.primeraNoche.orden, otras: p.otrasNoches.orden },
  };
}

/** Uno del catálogo (`especial` va separado por comas, como los recordatorios); si no está, desconocido. */
export function deCatalogo(id: string, p: PersonajeDto | undefined): ConOrden {
  if (!p) return { personaje: desconocido(id), orden: { primera: null, otras: null } };
  const recordatorios = [...listaRecordatorios(p.recordatorios), ...listaRecordatorios(p.recordatoriosGlobales)];
  return conocido(p, { recordatorios, repetible: listaRecordatorios(p.especial).includes(ESPECIAL_REPETIBLE) });
}

/** Uno propio del guion. */
export const propio = (p: PersonajePropio): ConOrden => conocido(p, { recordatorios: p.recordatorios, repetible: p.repetible });
