import type { RitualDto } from '../../dto/rituales/RitualDto';
import type { RitualSignupListDto } from '../../dto/rituales/RitualSignupListDto';
import type { ListaVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/ListaVillacuervosDto';
import type { PartidaPublicadaVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/PartidaPublicadaVillacuervosDto';
import { esGestionado, type RitualAttendanceMode } from './rituals';

/** Lo más que abarca una consulta de la agenda. */
export const MAX_RANGE_DAYS = 120;

/** El intervalo de la agenda que se pide, comprobado y en ISO. */
export function comprobarIntervalo(from: string, to: string): { desde: string; hasta: string } {
  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime()) || toDate <= fromDate) {
    throw new Error('El intervalo de fechas no es válido.');
  }
  if (toDate.getTime() - fromDate.getTime() > MAX_RANGE_DAYS * 24 * 60 * 60 * 1000) {
    throw new Error(`El intervalo no puede superar los ${MAX_RANGE_DAYS} días.`);
  }
  return { desde: fromDate.toISOString(), hasta: toDate.toISOString() };
}

/**
 * Cómo se apunta la gente aquí, o undefined si no se apunta. Las partidas
 * online de La Secta tienen inscripción, salvo las publicadas también en
 * Villacuervos, porque allí ya tienen sus listas (a no ser que se lleve la
 * inscripción aquí). En las presenciales y los eventos solo se avisa de que se
 * piensa ir, salvo en un evento gestionado, que es una inscripción de verdad
 * (la acepta la organización).
 */
export function modoDeAsistencia(ritual: RitualDto): RitualAttendanceMode | undefined {
  if (ritual.source !== 'secta') return undefined;
  if (ritual.type === 'partida_online') {
    if (ritual.villacuervosPlayId) return ritual.signupsInLaSecta ? 'inscripcion' : undefined;
    return 'inscripcion';
  }
  if (esGestionado(ritual)) return 'inscripcion';
  return 'intencion';
}

/** Las listas de inscripción de una partida de Villacuervos, en su orden. */
export function listasDeInscripcion(lists: ListaVillacuervosDto[]): RitualSignupListDto[] {
  return [...lists]
    .sort((a, b) => a.order - b.order)
    .map((l) => ({
      name: l.name.trim(),
      order: l.order,
      maxPlayers: l.max_players ?? undefined,
      playerCount: l.player_count
    }));
}

/**
 * Una partida de Villacuervos que no se convocó aquí, como ritual de la agenda;
 * null si su fecha no vale.
 */
export function partidaAjena(play: PartidaPublicadaVillacuervosDto, link: string): RitualDto | null {
  const date = new Date(play.date);
  if (isNaN(date.getTime())) return null;
  return {
    id: `villacuervos-${play.id}`,
    type: play.in_person ? 'partida_presencial' : 'partida_online',
    managedBy: play.in_person ? undefined : 'villacuervos',
    title: play.name,
    startsAt: date.toISOString(),
    link,
    scriptName: play.script_name ?? undefined,
    // Las plazas van por lista (narración, jugadores...): sumarlas no dice nada.
    signupLists: listasDeInscripcion(play.lists),
    status: 'programado',
    createdBy: 'villacuervos',
    createdAt: date.toISOString(),
    source: 'villacuervos'
  };
}
