import type { RitualInputDto } from '../../dto/rituales/RitualInputDto';
import type { NuevaPartidaPublicadaVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/NuevaPartidaPublicadaVillacuervosDto';
import { MAX_RECURRENCE_DAYS, MAX_RECURRENCE_MONTHS, RITUAL_STATUSES, RITUAL_TYPES } from './rituals';

/** Un texto recortado, o null si no hay nada. */
export function textoLimpio(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed ? trimmed : null;
}

/**
 * Lo que llega al convocar o editar un ritual, comprobado. `narradorExiste` dice
 * si existe la cuenta del narrador indicado (true si no se indica ninguno).
 */
export function comprobarRitual(raw: any, narradorExiste: boolean): RitualInputDto {
  const text = textoLimpio;

  const type = raw?.type;
  if (!RITUAL_TYPES.includes(type)) {
    throw new Error('El tipo de ritual no es válido.');
  }

  const title = text(raw.title);
  if (!title) {
    throw new Error('El ritual necesita un título.');
  }

  // Las partidas online que se convocan aquí son siempre de La Secta: las
  // de Villacuervos solo se leen de su API.
  const managedBy = type === 'partida_online' ? 'secta' : null;

  const startsAt = new Date(raw.startsAt);
  if (isNaN(startsAt.getTime())) {
    throw new Error('La fecha de convocatoria no es válida.');
  }

  // Solo las jornadas tienen fecha de fin; una partida es una convocatoria.
  let endsAt: string | null = null;
  if (type === 'jornada' && text(raw.endsAt)) {
    const end = new Date(raw.endsAt);
    if (isNaN(end.getTime())) {
      throw new Error('La fecha de fin no es válida.');
    }
    if (end < startsAt) {
      throw new Error('Las jornadas no pueden terminar antes de empezar.');
    }
    endsAt = end.toISOString();
  }

  // La periodicidad es cosa de las partidas presenciales: cada tantos días,
  // o cada tantos meses en el mismo día de la semana del mes.
  const given = (value: unknown) => value !== undefined && value !== null && value !== '';
  let recurrenceDays: number | null = null;
  let recurrenceMonths: number | null = null;
  let recurrenceUntil: string | null = null;
  if (type === 'partida_presencial' && given(raw.recurrenceDays) && given(raw.recurrenceMonths)) {
    throw new Error('Una partida se repite cada tantos días o cada tantos meses, no las dos cosas.');
  }
  if (type === 'partida_presencial' && given(raw.recurrenceDays)) {
    recurrenceDays = Number(raw.recurrenceDays);
    if (!Number.isInteger(recurrenceDays) || recurrenceDays < 1 || recurrenceDays > MAX_RECURRENCE_DAYS) {
      throw new Error(`La periodicidad debe ser un número de días entre 1 y ${MAX_RECURRENCE_DAYS}.`);
    }
  }
  if (type === 'partida_presencial' && given(raw.recurrenceMonths)) {
    recurrenceMonths = Number(raw.recurrenceMonths);
    if (!Number.isInteger(recurrenceMonths) || recurrenceMonths < 1 || recurrenceMonths > MAX_RECURRENCE_MONTHS) {
      throw new Error(`La periodicidad debe ser un número de meses entre 1 y ${MAX_RECURRENCE_MONTHS}.`);
    }
  }
  if (recurrenceDays || recurrenceMonths) {
    if (text(raw.recurrenceUntil)) {
      const until = new Date(raw.recurrenceUntil);
      if (isNaN(until.getTime())) {
        throw new Error('La fecha final de la repetición no es válida.');
      }
      if (until < startsAt) {
        throw new Error('La repetición no puede acabar antes de la primera partida.');
      }
      recurrenceUntil = until.toISOString();
    }
  }

  let maxPlayers: number | null = null;
  if (raw.maxPlayers !== undefined && raw.maxPlayers !== null && raw.maxPlayers !== '') {
    maxPlayers = Number(raw.maxPlayers);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 1) {
      throw new Error('El número máximo de jugadores no es válido.');
    }
  }

  const storytellerId = text(raw.storytellerId);
  if (storytellerId && !narradorExiste) {
    throw new Error('El narrador indicado no existe.');
  }

  const status = raw.status ?? 'programado';
  if (!RITUAL_STATUSES.includes(status)) {
    throw new Error('El estado del ritual no es válido.');
  }

  return {
    type,
    managedBy,
    title,
    description: text(raw.description),
    startsAt: startsAt.toISOString(),
    endsAt,
    location: type === 'partida_online' ? null : text(raw.location),
    link: text(raw.link),
    scriptName: type === 'jornada' ? null : text(raw.scriptName),
    maxPlayers,
    storytellerId,
    recurrenceDays,
    recurrenceMonths,
    recurrenceUntil,
    status,
    // Solo surte efecto en las online publicadas en Villacuervos (ver modoDeAsistencia);
    // al crear, el servicio lo ajusta según si de verdad se publica allí.
    signupsInLaSecta: raw.signupsInLaSecta === true,
    // Gestionar la inscripción es cosa de los eventos
    managedSignups: type === 'jornada' && raw.managedSignups === true
  };
}

/**
 * La partida que se publica en Villacuervos al convocar una online también allí.
 * Si la inscripción se lleva aquí, `apuntarseEn` es la dirección donde apuntarse
 * y va al final de la descripción de Villacuervos (la de aquí no cambia).
 */
export function publicacionEnVillacuervos(
  input: RitualInputDto,
  apuntarseEn: string | undefined
): NuevaPartidaPublicadaVillacuervosDto {
  if (input.type !== 'partida_online') {
    throw new Error('Solo las partidas online se pueden crear también en Villacuervos.');
  }
  const apuntarse = apuntarseEn ? `Apúntate en <a href="${apuntarseEn}">la web de La Secta</a>.` : null;
  const texto = [input.description, apuntarse].filter(Boolean).join('\n\n') || null;
  return {
    name: input.title,
    date: input.startsAt,
    text: texto,
    link: input.link ?? null,
    in_person: false,
    public: true,
    lists: [{ name: 'Jugadores', order: 1, max_players: input.maxPlayers ?? null }]
  };
}
