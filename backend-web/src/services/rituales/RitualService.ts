import crypto from 'crypto';
import { RitualRepository } from '../../repositories/sqlite/rituales/RitualRepository';
import { RitualSignupRepository } from '../../repositories/sqlite/rituales/RitualSignupRepository';
import type { IRitualRepository } from '../../interfaces/repositories/rituales/IRitualRepository';
import type { IRitualSignupRepository } from '../../interfaces/repositories/rituales/IRitualSignupRepository';
import type { RitualDto } from '../../dto/rituales/RitualDto';
import type { RitualInputDto } from '../../dto/rituales/RitualInputDto';
import type { PartidaVillacuervosDto } from '../../dto/rituales/PartidaVillacuervosDto';
import type { RitualSignupCandidateDto } from '../../dto/rituales/RitualSignupCandidateDto';
import { UserRepository } from '../../repositories/sqlite/usuarios/UserRepository';
import type { IUserRepository } from '../../interfaces/repositories/usuarios/IUserRepository';
import { VillacuervosService } from '../villacuervos/VillacuervosService';
import { FotosRitual } from './FotosRitual';
import { RitualModel } from '../../models/rituales/RitualModel';
import { InscripcionRitualModel } from '../../models/rituales/InscripcionRitualModel';
import { UserModel } from '../../models/usuarios/UserModel';
import { comprobarIntervalo, listasDeInscripcion, modoDeAsistencia, partidaAjena } from '../../models/rituales/agenda';
import { comprobarRitual, publicacionEnVillacuervos, textoLimpio } from '../../models/rituales/convocatoria';
import {
  candidatosAInscribir,
  comprobarGestion,
  comprobarQuePuedeRetirarse,
  inscripcionesSinGestion,
  noApuntado,
  puedeCambiarRitual,
  repartirInscripciones,
  repeticionAApuntarse,
  yaApuntado
} from '../../models/rituales/inscripcion';
import { esGestionado } from '../../models/rituales/rituals';
import { esNarrador } from '../../models/usuarios/roles';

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

  /**
   * La gente apuntada, la que puede ver quien lo pide: en un evento gestionado, solo las
   * inscripciones aceptadas (más las pendientes que le tocan, ver repartirInscripciones).
   */
  private async withAttendees(rituals: RitualDto[], viewerId?: string): Promise<RitualDto[]> {
    const open = rituals.filter((r) => modoDeAsistencia(r));
    const attendees = await this.inscripciones.deRituales(open.map((r) => r.id));
    const viewer = open.some(esGestionado) && viewerId ? await this.usuarios.buscar(viewerId) : undefined;
    for (const r of open) {
      r.signupsEnabled = true;
      r.attendanceMode = modoDeAsistencia(r);
      const guardadas = attendees.get(r.id) ?? [];
      if (esGestionado(r)) {
        Object.assign(r, repartirInscripciones(guardadas, r, viewer));
      } else {
        r.managedSignups = undefined;
        r.attendees = inscripcionesSinGestion(guardadas);
      }
    }
    return rituals;
  }

  /** Un evento gestionado que organiza quien pide: si no, el error que corresponda. */
  private async managedTarget(actorId: string, id: string): Promise<RitualDto> {
    const ritual = await this.rituales.buscar(id);
    comprobarGestion(ritual, ritual ? await this.usuarios.buscar(actorId) : undefined);
    return ritual;
  }

  /**
   * Quien organiza un evento gestionado da por buena la inscripción de alguien: la que
   * pidió (por ejemplo, al recibir su pago) o una que no pidió desde la web. Pasa a
   * verse, detrás de las ya aceptadas.
   */
  async acceptSignup(actorId: string, id: string, userId: string): Promise<RitualDto> {
    await this.managedTarget(actorId, id);
    const user = await this.usuarios.buscar(userId);
    if (!user) {
      throw new Error('La persona que quieres inscribir no existe.');
    }
    if (!(await this.inscripciones.aceptar({ ritualId: id, occurrence: '', userId }))) {
      throw new Error(`${user.username} ya estaba inscrita.`);
    }
    return (await this.getById(id, actorId))!;
  }

  /** Quien organiza un evento gestionado rechaza una solicitud o quita una inscripción. */
  async removeSignup(actorId: string, id: string, userId: string): Promise<RitualDto> {
    await this.managedTarget(actorId, id);
    if (!(await this.inscripciones.desapuntar({ ritualId: id, occurrence: '', userId }))) {
      throw new Error('Esa persona no estaba apuntada.');
    }
    return (await this.getById(id, actorId))!;
  }

  /** A quién puede inscribir la organización: las cuentas confirmadas que aún no están inscritas. */
  async listSignupCandidates(actorId: string, id: string): Promise<RitualSignupCandidateDto[]> {
    await this.managedTarget(actorId, id);
    const guardadas = (await this.inscripciones.deRituales([id])).get(id) ?? [];
    return candidatosAInscribir(await this.usuarios.todos(), guardadas);
  }

  /** Convocar partidas y eventos puede cualquier persona registrada. */
  private async checkCanConvoke(userId: string): Promise<void> {
    if (!(await this.usuarios.buscar(userId))) {
      throw new Error('Usuario no encontrado.');
    }
  }

  /** Modificar o cancelar un ritual es cosa de quien lo convocó, o de narradores y administradores. */
  private async checkCanEdit(userId: string, id: string): Promise<void> {
    const user = await this.usuarios.buscar(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    const ritual = await this.rituales.buscar(id);
    if (!ritual) {
      throw new Error('El ritual no existe.');
    }
    if (!puedeCambiarRitual(ritual, user)) {
      throw new Error('Acceso denegado. Solo quien convocó el ritual (o un narrador) puede cambiarlo.');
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
      await this.withAttendees((await this.rituales.entre(fromIso, toIso)).map(withVillacuervosUrl), viewerId),
      viewerId
    );
    const external = await this.listVillacuervosPlays(fromIso, toIso, own);

    return [...own, ...external].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }

  /** Quién puede narrar: para elegirlo al convocar un ritual. */
  async listStorytellers(userId: string): Promise<Array<{ id: string; username: string }>> {
    await this.checkCanConvoke(userId);
    return (await this.usuarios.todos())
      .filter(esNarrador)
      .map((u) => ({ id: u.id, username: u.username }))
      .sort((a, b) => a.username.localeCompare(b.username));
  }

  /** Un ritual, con las fotos que puede ver quien lo pide. */
  async getById(id: string, viewerId?: string): Promise<RitualDto | undefined> {
    const ritual = await this.rituales.buscar(id);
    if (!ritual) return undefined;
    return (await this.fotos.adjuntar(await this.withAttendees([withVillacuervosUrl(ritual)], viewerId), viewerId))[0];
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

  /**
   * Se desapunta uno mismo. En un evento gestionado solo se retira una solicitud
   * pendiente: una inscripción aceptada la quita la organización.
   */
  async leave(userId: string, id: string, rawOccurrence: unknown): Promise<RitualDto> {
    const { ritual, occurrence } = await this.signupTarget(id, rawOccurrence);
    if (ritual.managedSignups) {
      comprobarQuePuedeRetirarse(ritual, await this.inscripciones.buscar({ ritualId: id, occurrence, userId }));
    }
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
    await this.checkCanConvoke(userId);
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
    await this.checkCanEdit(userId, id);
    const input = await this.validate(raw);
    await this.rituales.modificar(id, input);
    return (await this.getById(id, userId))!;
  }

  async delete(userId: string, id: string): Promise<void> {
    await this.checkCanEdit(userId, id);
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
