import { BaseVillacuervosRepository } from '@lasecta/backend-comun/repositories/api/BaseVillacuervosRepository';
import type { IFuentePersonajesRepository } from '../../../interfaces/repositories/catalogo/IFuentePersonajesRepository';
import type { RolVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/RolVillacuervosDto';
import type { PersonajeDeFuenteDto } from '../../../dto/catalogo/PersonajeDeFuenteDto';
import { TIPOS_PERSONAJE, TipoPersonaje } from '../../../models/catalogo/TipoPersonaje';
import { normalizarIdPersonaje } from '../../../models/personajes/idPersonaje';

/**
 * Otra versión de un icono de Villacuervos: el mismo archivo dentro de una
 * carpeta (…/townsfolk/washerwoman.png → …/townsfolk/alt/washerwoman.png).
 */
export function urlVarianteIcono(url: string, carpeta: 'alt' | 'third'): string {
  const u = new URL(url);
  const partes = u.pathname.split('/');
  partes.splice(partes.length - 1, 0, carpeta);
  u.pathname = partes.join('/');
  return u.toString();
}

/**
 * Qué icono de Villacuervos es el bueno y cuál el malvado, según el tipo:
 * - Aldeanos y forasteros: el normal es el bueno; «alt», el malvado.
 * - Esbirros y demonios: el normal es el malvado; «alt», el bueno.
 * - Viajeros: el normal es neutral; «alt», el bueno, y «third», el malvado.
 * - Legendarios y lóricos: solo el normal.
 */
export function iconosPorAlineamiento(tipo: TipoPersonaje, imagen: string | null): { bueno: string | null; malvado: string | null } {
  const variantes = VARIANTES[tipo];
  if (!imagen || !variantes) return { bueno: null, malvado: null };
  const icono = (carpeta: Variante) => (carpeta === 'normal' ? imagen : urlVarianteIcono(imagen, carpeta));
  return { bueno: icono(variantes[0]), malvado: icono(variantes[1]) };
}

type Variante = 'normal' | 'alt' | 'third';
/** El icono bueno y el malvado de cada tipo (los que no están, no tienen). */
const VARIANTES: Partial<Record<TipoPersonaje, [Variante, Variante]>> = {
  townsfolk: ['normal', 'alt'],
  outsider: ['normal', 'alt'],
  minion: ['alt', 'normal'],
  demon: ['alt', 'normal'],
  traveller: ['alt', 'third'],
};

/**
 * Traduce un rol de la API de Villacuervos a nuestro modelo. Es el único sitio
 * que conoce los dos formatos; null si el rol no sirve (sin id, nombre o tipo conocido).
 */
export function personajeDesdeVillacuervos(rol: RolVillacuervosDto): PersonajeDeFuenteDto | null {
  if (!rol?.key || !rol.name || !TIPOS_PERSONAJE.includes(rol.type as TipoPersonaje)) return null;
  const tipo = rol.type as TipoPersonaje;
  const { bueno, malvado } = iconosPorAlineamiento(tipo, rol.image);
  const iconos = { iconoOrigen: rol.image, iconoBuenoOrigen: bueno, iconoMalvadoOrigen: malvado };
  return { id: normalizarIdPersonaje(rol.key), tipo, edicion: rol.edition, ...textosDe(rol), ...nochesDe(rol), ...iconos };
}

/** Lo que dice el rol (en inglés: las traducciones van aparte). */
const textosDe = (rol: RolVillacuervosDto) => ({
  nombre: rol.name,
  habilidad: rol.ability ?? '',
  recordatorios: rol.reminders,
  recordatoriosGlobales: rol.global_reminders,
  especial: rol.special,
});

/** Cuándo se despierta y si cambia la preparación. */
const nochesDe = (rol: RolVillacuervosDto) => ({
  primeraNoche: { orden: rol.first_night_order, recordatorio: rol.first_night },
  otrasNoches: { orden: rol.other_nights_order, recordatorio: rol.other_nights },
  preparacion: !!rol.setup,
});

/** Villacuervos como fuente de personajes: pide sus roles (sin caché) y los traduce a nuestro modelo. */
export class VillacuervosPersonajesRepository extends BaseVillacuervosRepository implements IFuentePersonajesRepository {
  async obtenerPersonajes(): Promise<PersonajeDeFuenteDto[]> {
    const roles = await this.fetchRoles();
    return roles.map(personajeDesdeVillacuervos).filter((p): p is PersonajeDeFuenteDto => p !== null);
  }

  descargarIcono(url: string): Promise<Buffer | null> {
    return this.descargarImagen(url);
  }
}
