import crypto from 'crypto';
import { RitualRepository } from '../../../repositories/sqlite/web/rituales/RitualRepository';
import { RitualSignupRepository } from '../../../repositories/sqlite/web/rituales/RitualSignupRepository';
import type { IRitualRepository } from '../../../interfaces/repositories/web/rituales/IRitualRepository';
import type { IRitualSignupRepository } from '../../../interfaces/repositories/web/rituales/IRitualSignupRepository';
import type { RitualDto } from '../../../dto/web/rituales/RitualDto';
import type { RitualInputDto } from '../../../dto/web/rituales/RitualInputDto';
import type { PartidaVillacuervosDto } from '../../../dto/web/rituales/PartidaVillacuervosDto';
import { UserRepository } from '../../../repositories/sqlite/web/usuarios/UserRepository';
import type { IUserRepository } from '../../../interfaces/repositories/web/usuarios/IUserRepository';
import { VillacuervosService } from '../../comun/villacuervos/VillacuervosService';
import { FotosRitual } from './FotosRitual';
import { RitualModel } from '../../../models/web/rituales/RitualModel';
import { InscripcionRitualModel } from '../../../models/web/rituales/InscripcionRitualModel';
import { UserModel } from '../../../models/web/usuarios/UserModel';
import { comprobarIntervalo, listasDeInscripcion, modoDeAsistencia, partidaAjena } from '../../../models/web/rituales/agenda';
import { comprobarRitual, publicacionEnVillacuervos, textoLimpio } from '../../../models/web/rituales/convocatoria';
import { noApuntado, repeticionAApuntarse, yaApuntado } from '../../../models/web/rituales/inscripcion';
import { esNarrador, organiza } from '../../../models/web/usuarios/roles';

function villacuervosPlayUrl(playId: number, slug: string): string {
  return `https://villacuervos.es/partidas/${process.env.VILLACUERVOS_CULT_SLUG}/${playId}/${slug}`;
}

/**
 * El enlace a una partida en la web de La Secta: la agenda de rituales en su día
 * (en hora de España, como la ve la web) con la partida abierta.
 */
function laSectaRitualUrl(id: string, startsAt: string): string {
  const raw = process.env.VITE_CLIENT_URL || 'http://localhost:5173';
  const base = raw.endsWith('/') ? raw.slice(0, -1) : raw;
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(startsAt));
  return `${base}/rituales?dia=${dia}&ritual=${encodeURIComponent(id)}`;
}

function withVillacuervosUrl(ritual: RitualDto): RitualDto {
  if (ritual.villacuervosPlayId && ritual.villacuervosSlug) {
    ritual.villacuervosUrl = villacuervosPlayUrl(ritual.villacuervosPlayId, ritual.villacuervosSlug);
  }
  return ritual;
}

export class RitualService {
  private readonly rituales: RitualModel;
  private readonly usuarios: UserModel;
  private readonly inscripciones: InscripcionRitualModel;

  constructor(
    rituales: IRitualRepository = new RitualRepository(),
    usuarios: IUserRepository = new UserRepository(),
    private villacuervosService = new VillacuervosService(),
    inscripciones: IRitualSignupRepository = new RitualSignupRepository(),
    private fotos = new FotosRitual()
  ) {
    this.rituales = new RitualModel(rituales);
    this.usuarios = new UserModel(usuarios);
    this.inscripciones = new InscripcionRitualModel(inscripciones);
  }

  private async withAttendees(rituals: RitualDto[]): Promise<RitualDto[]> {
    const open = rituals.filter((r) => modoDeAsistencia(r));
    const attendees = await this.inscripciones.deRituales(open.map((r) => r.id));
    for (const r of open) {
      r.signupsEnabled = true;
      r.attendanceMode = modoDeAsistencia(r);
      r.attendees = attendees.get(r.id) ?? [];
    }
    return rituals;
  }

  /** Convocar, modificar y cancelar rituales es cosa de narradores y administradores. */
  private async checkOrganizerPermission(userId: string): Promise<void> {
    const user = await this.usuarios.buscar(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    if (!organiza(user)) {
      throw new Error('Acceso denegado. Se requiere el rol de narrador.');
    }
  }

  /**
   * La agenda de un intervalo: los rituales propios y, junto a ellos, las
   * partidas pendientes de La Secta en Villacuervos que no se hayan apuntado
   * aquí. Las listas de inscripción se leen de Villacuervos en cada consulta,
   * también para las partidas de aquí publicadas allí. Si Villacuervos no
   * responde, la agenda se sirve igualmente, sin sus partidas ni sus listas.
   */
  async listBetween(from: string, to: string, viewerId?: string): Promise<RitualDto[]> {
    const { desde: fromIso, hasta: toIso } = comprobarIntervalo(from, to);
    const own = await this.fotos.adjuntar(
      await this.withAttendees((await this.rituales.entre(fromIso, toIso)).map(withVillacuervosUrl)),
      viewerId
    );
    const external = await this.listVillacuervosPlays(fromIso, toIso, own);

    return [...own, ...external].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }

  /** Quién puede narrar: para elegirlo al convocar un ritual. */
  async listStorytellers(userId: string): Promise<Array<{ id: string; username: string }>> {
    await this.checkOrganizerPermission(userId);
    return (await this.usuarios.todos())
      .filter(esNarrador)
      .map((u) => ({ id: u.id, username: u.username }))
      .sort((a, b) => a.username.localeCompare(b.username));
  }

  /** Un ritual, con las fotos que puede ver quien lo pide. */
  async getById(id: string, viewerId?: string): Promise<RitualDto | undefined> {
    const ritual = await this.rituales.buscar(id);
    if (!ritual) return undefined;
    return (await this.fotos.adjuntar(await this.withAttendees([withVillacuervosUrl(ritual)]), viewerId))[0];
  }

  /**
   * Comprueba que se puede apuntar o desapuntar de esa partida (o de esa
   * repetición, en una serie) y devuelve la clave de la repetición.
   */
  private async signupTarget(id: string, rawOccurrence: unknown): Promise<{ ritual: RitualDto; occurrence: string }> {
    const ritual = await this.getById(id);
    if (!ritual) {
      throw new Error('El ritual no existe.');
    }
    const occurrence = repeticionAApuntarse(ritual, rawOccurrence, Date.now());
    return { ritual, occurrence };
  }

  /**
   * Apunta a alguien a una partida, o anota que quiere asistir a una presencial
   * o a un evento. Las plazas no limitan: se apunta igual.
   */
  async signUp(userId: string, id: string, rawOccurrence: unknown): Promise<RitualDto> {
    const { ritual, occurrence } = await this.signupTarget(id, rawOccurrence);
    if (!(await this.inscripciones.apuntar({ ritualId: id, occurrence, userId }))) {
      throw new Error(yaApuntado(ritual));
    }
    return (await this.getById(id, userId))!;
  }

  async leave(userId: string, id: string, rawOccurrence: unknown): Promise<RitualDto> {
    const { ritual, occurrence } = await this.signupTarget(id, rawOccurrence);
    if (!(await this.inscripciones.desapuntar({ ritualId: id, occurrence, userId }))) {
      throw new Error(noApuntado(ritual));
    }
    return (await this.getById(id, userId))!;
  }

  /**
   * Convoca un ritual. Una partida online puede publicarse a la vez en
   * Villacuervos: se crea allí primero, y si Villacuervos la rechaza no se
   * guarda nada, para que no quede una mitad sin la otra.
   */
  async create(userId: string, raw: any): Promise<RitualDto> {
    await this.checkOrganizerPermission(userId);
    const input = await this.validate(raw);
    // El id, antes de publicarla en Villacuervos: su descripción enlaza aquí
    const id = crypto.randomUUID();

    let villacuervos: PartidaVillacuervosDto | undefined;
    if (raw?.alsoInVillacuervos === true) {
      // Si la inscripción se lleva aquí, la de Villacuervos dice dónde apuntarse
      const apuntarseEn = raw?.signupsInLaSecta === true ? laSectaRitualUrl(id, input.startsAt) : undefined;
      const play = await this.villacuervosService.createPlay(userId, publicacionEnVillacuervos(input, apuntarseEn));
      villacuervos = { playId: play.id, slug: play.slug };
    }

    // Llevar la inscripción aquí solo tiene sentido si la partida se publica en Villacuervos.
    input.signupsInLaSecta = !!villacuervos && raw?.signupsInLaSecta === true;

    await this.rituales.convocar({ ...input, id, createdBy: userId, villacuervos });
    return (await this.getById(id, userId))!;
  }

  async update(userId: string, id: string, raw: any): Promise<RitualDto> {
    await this.checkOrganizerPermission(userId);
    if (!(await this.rituales.buscar(id))) {
      throw new Error('El ritual no existe.');
    }
    const input = await this.validate(raw);
    await this.rituales.modificar(id, input);
    return (await this.getById(id, userId))!;
  }

  async delete(userId: string, id: string): Promise<void> {
    await this.checkOrganizerPermission(userId);
    if (!(await this.rituales.buscar(id))) {
      throw new Error('El ritual no existe.');
    }
    // Sus fotos, del disco (de la base de datos se van con el ritual)
    await this.fotos.borrarDelRitual(id);
    await this.rituales.borrar(id);
  }

  /** Comprueba lo que llega al convocar o editar (la regla, en el modelo); aquí solo se busca al narrador. */
  private async validate(raw: any): Promise<RitualInputDto> {
    const narradorId = textoLimpio(raw?.storytellerId);
    return comprobarRitual(raw, !narradorId || !!(await this.usuarios.buscar(narradorId)));
  }

  private async listVillacuervosPlays(from: string, to: string, own: RitualDto[]): Promise<RitualDto[]> {
    let plays;
    try {
      plays = await this.villacuervosService.getPendingPlays();
    } catch (error) {
      console.warn('[RITUALES] No se pudieron leer las partidas de Villacuervos:', (error as Error).message);
      return [];
    }

    // Una partida que se convocó aquí y se publicó también en Villacuervos no
    // se muestra dos veces: se queda la de aquí, con las listas de allí.
    const playsById = new Map(plays.map((play) => [play.id, play]));
    for (const ritual of own) {
      const play = ritual.villacuervosPlayId ? playsById.get(ritual.villacuervosPlayId) : undefined;
      // Si la inscripción se lleva aquí, se muestran los apuntados de aquí, no las listas de allí.
      if (play && !ritual.signupsInLaSecta) ritual.signupLists = listasDeInscripcion(play.lists);
    }
    const linked = new Set(own.map((r) => r.villacuervosPlayId).filter(Boolean));

    return plays
      .filter((play) => !linked.has(play.id))
      .map((play) => partidaAjena(play, villacuervosPlayUrl(play.id, play.slug)))
      .filter((r): r is RitualDto => !!r && r.startsAt >= from && r.startsAt < to);
  }
}
