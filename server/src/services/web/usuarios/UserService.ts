import { UserRepository } from '../../../repositories/sqlite/web/usuarios/UserRepository';
import type { IUserRepository } from '../../../interfaces/repositories/web/usuarios/IUserRepository';
import { FOTO_PERFIL } from '../../../models/web/usuarios/fotoPerfil';
import type { UserDto } from '../../../dto/web/usuarios/UserDto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendConfirmationEmail, sendPasswordResetEmail } from '../../../infra/mailer';
import { RoleRequestRepository } from '../../../repositories/sqlite/web/usuarios/RoleRequestRepository';
import type { RoleRequestDto } from '../../../dto/web/usuarios/RoleRequestDto';
import type { IRoleRequestRepository } from '../../../interfaces/repositories/web/usuarios/IRoleRequestRepository';
import { comprobarImagen, leerDataUrl } from '../../../models/comun/imagenes';
import { ImagenDiscoRepository, ImagenRepository } from '../../../repositories/disco/comun/ImagenRepository';

// Duración del token de sesión: un día por defecto, 30 con «Recordarme».
const SESSION_TTL = '1d';
const SESSION_REMEMBER_TTL = '30d';

/**
 * Cuánto vale el enlace de confirmación. Pasado el plazo la cuenta sin
 * confirmar se borra y su nombre de usuario vuelve a estar libre.
 */
const CONFIRMATION_TTL_MS = 24 * 60 * 60 * 1000;

/** Cuánto vale el enlace para restablecer la contraseña. */
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

/** Respuesta a una petición de recuperación, exista o no el correo. */
const PASSWORD_RESET_REQUESTED_MESSAGE =
  'Si ese correo pertenece a alguna cuenta, recibirás en unos minutos un enlace para elegir una contraseña nueva.';

const hashResetToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

/** El usuario sin contraseña ni tokens: lo único que puede salir del servidor. */
function toPublicUser(user: UserDto): Partial<UserDto> {
  const {
    passwordHash: _,
    confirmationToken: __,
    confirmationTokenExpires: ___,
    passwordResetTokenHash: ____,
    passwordResetExpires: _____,
    ...publicUser
  } = user;
  return publicUser;
}

/** Campos del perfil que cada persona puede cambiar por sí misma. */
const PROFILE_EDITABLE_FIELDS = [
  'realName',
  'botcUsername',
  'email',
  'telegramUsername',
  'profilePicture',
  'vigilanteAlerts',
  'estadisticasPublicas'
] as const;

/** Las fotos de perfil se guardan por la hora en que se suben: avatars/AAAA/MM/DD/HH. */
function coleccionDeFotos(ahora = new Date()): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return ['avatars', ahora.getFullYear(), dos(ahora.getMonth() + 1), dos(ahora.getDate()), dos(ahora.getHours())].join('/');
}

export class UserService {
  constructor(
    private userRepository: IUserRepository = new UserRepository(),
    private roleRequestRepository: IRoleRequestRepository = new RoleRequestRepository(),
    private imagenRepository: ImagenRepository = new ImagenDiscoRepository()
  ) {}

  /**
   * Si la foto de perfil llega como imagen (data URL), se comprueba (FOTO_PERFIL),
   * se guarda y queda su ruta; si no (uno de los avatares de la web), se deja como viene.
   */
  private guardarFoto(foto: string): string {
    const imagen = leerDataUrl(foto);
    if (!imagen) return foto;
    const comprobada = comprobarImagen(imagen.datos, FOTO_PERFIL);
    if ('error' in comprobada) throw new Error(comprobada.error);
    try {
      return this.imagenRepository.guardar(coleccionDeFotos(), comprobada.formato, imagen.datos);
    } catch (error) {
      console.error('No se ha podido guardar la foto de perfil:', error);
      throw new Error('No se ha podido guardar la foto de perfil.');
    }
  }

  /**
   * Borra los registros que no se confirmaron a tiempo y libera sus nombres.
   * Se llama antes de todo lo que mira si una cuenta existe, para que una
   * caducada no ocupe el nombre ni se pueda revivir, y también periódicamente.
   */
  async purgeExpiredRegistrations(): Promise<number> {
    const purged = await this.userRepository.deleteExpiredUnconfirmed(new Date());
    if (purged > 0) {
      console.log(`[REGISTRO] ${purged} cuenta(s) sin confirmar caducada(s) y borrada(s).`);
    }
    return purged;
  }

  async registerUser(userData: Omit<UserDto, 'id' | 'passwordHash' | 'createdAt' | 'isConfirmed' | 'confirmationToken' | 'confirmationTokenExpires' | 'roles'>, passwordPlain: string): Promise<{ message: string }> {
    await this.purgeExpiredRegistrations();
    const existing = await this.userRepository.findByUsername(userData.username);
    if (existing) {
      throw new Error('El usuario ya existe');
    }
    
    const passwordHash = await bcrypt.hash(passwordPlain, 10);
    const confirmationToken = crypto.randomBytes(32).toString('hex');
    const confirmationTokenExpires = new Date(Date.now() + CONFIRMATION_TTL_MS);
    
    const user: UserDto = {
      ...userData,
      profilePicture: this.guardarFoto(userData.profilePicture),
      id: Date.now().toString(),
      passwordHash,
      isConfirmed: false,
      confirmationToken,
      confirmationTokenExpires,
      roles: [], // Adepto base sin roles específicos
      createdAt: new Date(),
    };
    
    await this.userRepository.save(user);
    
    try {
      await sendConfirmationEmail(user.email, user.username, confirmationToken);
    } catch (emailError) {
      console.error('Error al enviar el correo de confirmación:', emailError);
      // We don't fail the registration if email sending fails in dev, but in production we might want to.
      // For user friendliness, we will keep going, since the link is printed in console.
    }
    
    return { 
      message: 'Registro realizado con éxito. Por favor, revisa tu correo electrónico para confirmar tu cuenta en las próximas 24 horas.'
    };
  }

  async loginUser(username: string, passwordPlain: string, remember = false): Promise<{ user: Partial<UserDto>, token: string }> {
    await this.purgeExpiredRegistrations();
    const cleanUsername = (username || '').trim();
    const user = await this.userRepository.findByUsername(cleanUsername);
    if (!user) {
      console.log(`[LOGIN INTENTO FALLIDO] No existe ningún usuario registrado como: "${cleanUsername}"`);
      throw new Error('Credenciales inválidas');
    }

    const isValid = await bcrypt.compare(passwordPlain, user.passwordHash);
    if (!isValid) {
      console.log(`[LOGIN INTENTO FALLIDO] Contraseña no coincide para el usuario: "${user.username}"`);
      throw new Error('Credenciales inválidas');
    }

    if (!user.isConfirmed) {
      console.log(`[LOGIN INTENTO FALLIDO] El usuario "${user.username}" no está confirmado.`);
      throw new Error('Por favor, confirma tu correo electrónico antes de iniciar sesión.');
    }


    const JWT_SECRET = process.env.JWT_SECRET || 'secret';
    // «Recordarme» alarga la sesión; sin marcarla, dura un día (y el cliente la
    // guarda solo mientras el navegador siga abierto).
    const expiresIn = remember ? SESSION_REMEMBER_TTL : SESSION_TTL;
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn });
    return {
      user: toPublicUser(user),
      token
    };
  }

  async confirmUser(token: string): Promise<{ message: string }> {
    if (!token) {
      throw new Error('Token de confirmación no proporcionado.');
    }

    const user = await this.userRepository.findByConfirmationToken(token);
    if (!user) {
      throw new Error('Enlace de confirmación no válido.');
    }

    if (user.isConfirmed) {
      return { message: 'La cuenta ya ha sido confirmada anteriormente.' };
    }

    if (user.confirmationTokenExpires && user.confirmationTokenExpires < new Date()) {
      // Una cuenta caducada no se confirma: se borra y el nombre queda libre.
      await this.purgeExpiredRegistrations();
      throw new Error('El enlace de confirmación ha caducado. Vuelve a registrarte.');
    }

    user.isConfirmed = true;
    user.confirmationToken = undefined;
    user.confirmationTokenExpires = undefined;

    await this.userRepository.update(user);

    return { message: 'Cuenta confirmada con éxito. Ya puedes iniciar sesión.' };
  }

  /**
   * Envía a cada cuenta con ese correo un enlace para restablecer la contraseña.
   *
   * Responde lo mismo exista o no el correo, para no desvelar quién está
   * registrado.
   */
  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) {
      throw new Error('Indica el correo electrónico con el que te registraste.');
    }

    // Una cuenta caducada sin confirmar no se revive restableciendo la contraseña.
    await this.purgeExpiredRegistrations();
    const users = await this.userRepository.findAllByEmail(cleanEmail);
    for (const user of users) {
      const token = crypto.randomBytes(32).toString('hex');
      await this.userRepository.setPasswordReset({
        userId: user.id,
        tokenHash: hashResetToken(token),
        expires: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
      });
      try {
        await sendPasswordResetEmail(user.email, user.username, token);
      } catch (emailError) {
        console.error('Error al enviar el correo de recuperación de contraseña:', emailError);
      }
    }

    return { message: PASSWORD_RESET_REQUESTED_MESSAGE };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    if (!token) {
      throw new Error('Falta el token del enlace de recuperación.');
    }
    if (!newPassword) {
      throw new Error('Escribe la contraseña nueva.');
    }

    await this.purgeExpiredRegistrations();
    const user = await this.userRepository.findByPasswordResetTokenHash(hashResetToken(token));
    if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      throw new Error('El enlace no es válido o ha caducado. Pide uno nuevo desde «¿Has olvidado tu contraseña?».');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.userRepository.resetPassword(user.id, passwordHash);

    return { message: 'Contraseña cambiada. Ya puedes iniciar sesión con la nueva.' };
  }

  /** Los roles de un usuario, o null si no existe. */
  async rolesDe(userId: string): Promise<string[] | null> {
    return (await this.userRepository.findById(userId))?.roles ?? null;
  }

  async getProfile(userId: string): Promise<Partial<UserDto>> {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new Error('Usuario no encontrado');
    return toPublicUser(user);
  }

  async updateProfile(userId: string, updateData: Partial<UserDto>): Promise<Partial<UserDto>> {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new Error('Usuario no encontrado');

    // Solo los campos que cada cual puede editar de su propio perfil. Mezclar
    // el cuerpo de la petición tal cual permitía cambiarse los roles (y hacerse
    // admin) o darse por confirmado con un simple PUT.
    const editable: Partial<UserDto> = {};
    for (const field of PROFILE_EDITABLE_FIELDS) {
      if (updateData[field] !== undefined) (editable as any)[field] = updateData[field];
    }
    if (editable.vigilanteAlerts !== undefined) {
      editable.vigilanteAlerts = editable.vigilanteAlerts === true;
    }
    if (editable.estadisticasPublicas !== undefined) {
      editable.estadisticasPublicas = editable.estadisticasPublicas === true;
    }
    if (typeof editable.profilePicture === 'string') {
      editable.profilePicture = this.guardarFoto(editable.profilePicture);
    }

    const updatedUser = {
      ...user,
      ...editable,
      id: user.id // Asegurar que el ID no cambia
    };

    const savedUser = await this.userRepository.update(updatedUser);
    return toPublicUser(savedUser);
  }

  // LOGICA DE ROLES Y SOLICITUDES
  async createRoleRequest(userId: string, requestedRole: 'editor' | 'narrador'): Promise<RoleRequestDto> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    if (user.roles.includes(requestedRole)) {
      throw new Error(`Ya posees el rol de ${requestedRole}.`);
    }

    const userRequests = await this.roleRequestRepository.listAllForUser(userId);
    const hasPending = userRequests.some(
      (r) => r.requestedRole === requestedRole && r.status === 'pending'
    );

    if (hasPending) {
      throw new Error(`Ya tienes una solicitud pendiente para ser ${requestedRole}.`);
    }

    const req: RoleRequestDto = {
      id: 'req-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9),
      userId,
      requestedRole,
      status: 'pending',
      createdAt: new Date()
    };

    return await this.roleRequestRepository.save(req);
  }

  async listPendingRoleRequests(actorUserId: string): Promise<RoleRequestDto[]> {
    const actor = await this.userRepository.findById(actorUserId);
    if (!actor) {
      throw new Error('Usuario no encontrado.');
    }

    if (!actor.roles.includes('admin') && !actor.roles.includes('narrador')) {
      throw new Error('No tienes permisos para ver solicitudes de rol.');
    }

    return await this.roleRequestRepository.listPending();
  }

  async listAllRoleRequestsForUser(userId: string): Promise<RoleRequestDto[]> {
    return await this.roleRequestRepository.listAllForUser(userId);
  }

  async resolveRoleRequest(requestId: string, approve: boolean, actorUserId: string): Promise<{ message: string }> {
    const actor = await this.userRepository.findById(actorUserId);
    if (!actor) {
      throw new Error('Actor no encontrado.');
    }

    if (!actor.roles.includes('admin') && !actor.roles.includes('narrador')) {
      throw new Error('No tienes permisos para resolver solicitudes de rol.');
    }

    const request = await this.roleRequestRepository.findById(requestId);
    if (!request) {
      throw new Error('Solicitud no encontrada.');
    }

    if (request.status !== 'pending') {
      throw new Error('Esta solicitud ya ha sido resuelta.');
    }

    if (approve) {
      request.status = 'approved';
      const targetUser = await this.userRepository.findById(request.userId);
      if (targetUser) {
        if (!targetUser.roles.includes(request.requestedRole)) {
          targetUser.roles.push(request.requestedRole);
          await this.userRepository.update(targetUser);
        }
      }
    } else {
      request.status = 'rejected';
    }

    await this.roleRequestRepository.update(request);
    return { message: `Solicitud ${approve ? 'aprobada' : 'rechazada'} correctamente.` };
  }

  async listUsers(actorUserId: string): Promise<Partial<UserDto>[]> {
    const actor = await this.userRepository.findById(actorUserId);
    if (!actor) {
      throw new Error('Actor no encontrado.');
    }

    if (!actor.roles.includes('admin') && !actor.roles.includes('narrador') && !actor.roles.includes('editor')) {
      throw new Error('No tienes permisos para listar usuarios.');
    }

    const allUsers = await this.userRepository.listAll();
    return allUsers.map(toPublicUser);
  }

  async updateUserRoles(targetUserId: string, newRoles: ('editor' | 'narrador' | 'admin')[], actorUserId: string): Promise<Partial<UserDto>> {
    const actor = await this.userRepository.findById(actorUserId);
    if (!actor) {
      throw new Error('Actor no encontrado.');
    }

    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new Error('Usuario destino no encontrado.');
    }

    // Validar permisos del actor
    const isActorAdmin = actor.roles.includes('admin');
    const isActorNarrador = actor.roles.includes('narrador');

    if (!isActorAdmin && !isActorNarrador) {
      throw new Error('No tienes permisos para modificar roles.');
    }

    // Un narrador no puede asignar ni quitar el rol de administrador
    if (!isActorAdmin && isActorNarrador) {
      const hasAdminInNew = newRoles.includes('admin');
      const hasAdminInOld = targetUser.roles.includes('admin');
      if (hasAdminInNew !== hasAdminInOld) {
        throw new Error('Los Narradores no pueden asignar ni revocar el rol de Administrador.');
      }
    }

    targetUser.roles = newRoles;
    const updatedUser = await this.userRepository.update(targetUser);
    
    return toPublicUser(updatedUser);
  }
}
