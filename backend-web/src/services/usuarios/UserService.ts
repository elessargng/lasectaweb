import { UserRepository } from '../../repositories/sqlite/usuarios/UserRepository';
import type { IUserRepository } from '../../interfaces/repositories/usuarios/IUserRepository';
import { fotoPorGuardar } from '../../models/usuarios/fotoPerfil';
import type { UserDto } from '../../dto/usuarios/UserDto';
import type { PerfilPublicoDto } from '../../dto/usuarios/PerfilPublicoDto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { CorreoRepository } from '../../repositories/api/correo/CorreoRepository';
import type { ICorreoRepository } from '../../interfaces/repositories/correo/ICorreoRepository';
import { CorreoModel } from '../../models/correo/CorreoModel';
import { correoDeConfirmacion, correoDeRestablecer } from '../../models/correo/correos';
import { urlDelCliente } from '../../config/cliente';
import { leerConfigAdministrador, type ConfigAdministrador } from '../../config/administrador';
import { RoleRequestRepository } from '../../repositories/sqlite/usuarios/RoleRequestRepository';
import type { RoleRequestDto } from '../../dto/usuarios/RoleRequestDto';
import type { IRoleRequestRepository } from '../../interfaces/repositories/usuarios/IRoleRequestRepository';
import { ImagenDiscoRepository } from '@lasecta/backend-comun/repositories/disco/ImagenRepository';
import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import { UserModel } from '../../models/usuarios/UserModel';
import { SolicitudRolModel } from '../../models/usuarios/SolicitudRolModel';
import { FotoPerfilModel } from '../../models/usuarios/FotoPerfilModel';
import { organiza, problemaAlCambiarRoles, veLasCuentas } from '../../models/usuarios/roles';
import {
  PASSWORD_RESET_REQUESTED_MESSAGE,
  PASSWORD_RESET_TTL_MS,
  administradorAlDia,
  administradorNuevo,
  cambiosDePerfil,
  confirmacion,
  cuentaNueva,
  cuentaPublica,
  duracionDeSesion,
  enlaceDeRestablecerVale,
  idsDePerfiles,
  perfilPublico,
  problemaAlEntrar,
} from '../../models/usuarios/cuenta';
import {
  mensajeDeResolucion,
  problemaAlSolicitar,
  resolver,
  rolesTrasAprobar,
  solicitudNueva
} from '../../models/usuarios/solicitudesRol';

export class UserService {
  private readonly usuarios: UserModel;
  private readonly solicitudes: SolicitudRolModel;
  private readonly fotosPerfil: FotoPerfilModel;
  private readonly correos: CorreoModel;

  constructor(
    usuarios: IUserRepository = new UserRepository(),
    solicitudes: IRoleRequestRepository = new RoleRequestRepository(),
    imagenes: IImagenRepository = new ImagenDiscoRepository(),
    correos: ICorreoRepository = new CorreoRepository()
  ) {
    this.usuarios = new UserModel(usuarios);
    this.solicitudes = new SolicitudRolModel(solicitudes);
    this.fotosPerfil = new FotoPerfilModel(imagenes);
    this.correos = new CorreoModel(correos);
  }

  /**
   * La cuenta de administración inicial (ADMIN_USERNAME y ADMIN_PASSWORD, al arrancar):
   * si no existe se crea y, si existe, se pone al día con el entorno.
   */
  async sembrarAdministrador(admin: ConfigAdministrador | null = leerConfigAdministrador()): Promise<void> {
    if (!admin) {
      console.log('Seed: ADMIN_USERNAME or ADMIN_PASSWORD not set in env. Skipping admin seeding.');
      return;
    }
    try {
      const existente = await this.usuarios.porNombre(admin.username);
      const passwordHash = await bcrypt.hash(admin.password, 10);
      if (existente) {
        await this.usuarios.actualizar(administradorAlDia(existente, admin, passwordHash));
        console.log(`Seed: Admin user "${admin.username}" credentials updated from .env.`);
        return;
      }
      await this.usuarios.crear(administradorNuevo(admin, passwordHash, Date.now()));
      console.log(`Seed: Admin user "${admin.username}" created successfully.`);
    } catch (error) {
      console.error('Seed: Error seeding admin user:', error);
    }
  }

  /**
   * Si la foto de perfil llega como imagen (data URL), se comprueba (FOTO_PERFIL),
   * se guarda y queda su ruta; si no (uno de los avatares de la web), se deja como viene.
   */
  private guardarFoto(foto: string): string {
    const imagen = fotoPorGuardar(foto);
    if (!imagen) return foto;
    try {
      return this.fotosPerfil.guardar(imagen.formato, imagen.datos);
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
    const purged = await this.usuarios.purgarSinConfirmar(new Date());
    if (purged > 0) {
      console.log(`[REGISTRO] ${purged} cuenta(s) sin confirmar caducada(s) y borrada(s).`);
    }
    return purged;
  }

  async registerUser(userData: Omit<UserDto, 'id' | 'passwordHash' | 'createdAt' | 'isConfirmed' | 'confirmationToken' | 'confirmationTokenExpires' | 'roles'>, passwordPlain: string): Promise<{ message: string }> {
    await this.purgeExpiredRegistrations();
    const existing = await this.usuarios.porNombre(userData.username);
    if (existing) {
      throw new Error('El usuario ya existe');
    }
    
    const passwordHash = await bcrypt.hash(passwordPlain, 10);
    const confirmationToken = crypto.randomBytes(32).toString('hex');

    const user = cuentaNueva(userData, {
      id: Date.now().toString(),
      profilePicture: this.guardarFoto(userData.profilePicture),
      passwordHash,
      confirmationToken,
      ahora: Date.now()
    });

    await this.usuarios.crear(user);
    
    try {
      await this.correos.enviar(correoDeConfirmacion(user, confirmationToken, urlDelCliente()));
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
    const user = await this.usuarios.porNombre(cleanUsername);
    if (!user) {
      console.log(`[LOGIN INTENTO FALLIDO] No existe ningún usuario registrado como: "${cleanUsername}"`);
      throw new Error('Credenciales inválidas');
    }

    const isValid = await bcrypt.compare(passwordPlain, user.passwordHash);
    if (!isValid) {
      console.log(`[LOGIN INTENTO FALLIDO] Contraseña no coincide para el usuario: "${user.username}"`);
      throw new Error('Credenciales inválidas');
    }

    const problema = problemaAlEntrar(user);
    if (problema) {
      console.log(`[LOGIN INTENTO FALLIDO] El usuario "${user.username}" no está confirmado.`);
      throw new Error(problema);
    }

    const JWT_SECRET = process.env.JWT_SECRET || 'secret';
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: duracionDeSesion(remember) });
    return {
      user: cuentaPublica(user),
      token
    };
  }

  async confirmUser(token: string): Promise<{ message: string }> {
    if (!token) {
      throw new Error('Token de confirmación no proporcionado.');
    }

    const user = await this.usuarios.porTokenConfirmacion(token);
    if (!user) {
      throw new Error('Enlace de confirmación no válido.');
    }

    const estado = confirmacion(user, new Date());
    if (estado === 'ya') {
      return { message: 'La cuenta ya ha sido confirmada anteriormente.' };
    }
    if (estado === 'caducada') {
      // Una cuenta caducada no se confirma: se borra y el nombre queda libre.
      await this.purgeExpiredRegistrations();
      throw new Error('El enlace de confirmación ha caducado. Vuelve a registrarte.');
    }

    user.isConfirmed = true;
    user.confirmationToken = undefined;
    user.confirmationTokenExpires = undefined;

    await this.usuarios.actualizar(user);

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
    const users = await this.usuarios.porCorreo(cleanEmail);
    for (const user of users) {
      const token = crypto.randomBytes(32).toString('hex');
      await this.usuarios.guardarEnlaceRestablecer(user.id, token, new Date(Date.now() + PASSWORD_RESET_TTL_MS));
      try {
        await this.correos.enviar(correoDeRestablecer(user, token, urlDelCliente()));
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
    const user = await this.usuarios.porTokenRestablecer(token);
    if (!enlaceDeRestablecerVale(user, new Date())) {
      throw new Error('El enlace no es válido o ha caducado. Pide uno nuevo desde «¿Has olvidado tu contraseña?».');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.usuarios.cambiarClave(user.id, passwordHash);

    return { message: 'Contraseña cambiada. Ya puedes iniciar sesión con la nueva.' };
  }

  /** Los roles de un usuario, o null si no existe. */
  async rolesDe(userId: string): Promise<string[] | null> {
    return (await this.usuarios.buscar(userId))?.roles ?? null;
  }

  /** El perfil público de alguien, o null si no existe. */
  async perfilPublico(userId: string): Promise<PerfilPublicoDto | null> {
    const user = await this.usuarios.buscar(userId);
    return user ? perfilPublico(user) : null;
  }

  /** Los perfiles públicos de esas cuentas (de una lista separada por comas; las que existan). */
  async perfilesPublicos(lista: unknown): Promise<PerfilPublicoDto[]> {
    const ids = idsDePerfiles(lista);
    return ids.length ? (await this.usuarios.varias(ids)).map(perfilPublico) : [];
  }

  async getProfile(userId: string): Promise<Partial<UserDto>> {
    const user = await this.usuarios.buscar(userId);
    if (!user) throw new Error('Usuario no encontrado');
    return cuentaPublica(user);
  }

  async updateProfile(userId: string, updateData: Partial<UserDto>): Promise<Partial<UserDto>> {
    const user = await this.usuarios.buscar(userId);
    if (!user) throw new Error('Usuario no encontrado');

    const editable = cambiosDePerfil(updateData);
    if (typeof editable.profilePicture === 'string') {
      editable.profilePicture = this.guardarFoto(editable.profilePicture);
    }

    const updatedUser = {
      ...user,
      ...editable,
      id: user.id // Asegurar que el ID no cambia
    };

    const savedUser = await this.usuarios.actualizar(updatedUser);
    return cuentaPublica(savedUser);
  }

  // LOGICA DE ROLES Y SOLICITUDES
  async createRoleRequest(userId: string, requestedRole: 'editor' | 'narrador'): Promise<RoleRequestDto> {
    const user = await this.usuarios.buscar(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    const problema = problemaAlSolicitar(user, requestedRole, await this.solicitudes.deUsuario(userId));
    if (problema) throw new Error(problema);

    const id = 'req-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);
    const req = solicitudNueva(id, userId, requestedRole, new Date());
    return await this.solicitudes.crear(req);
  }

  async listPendingRoleRequests(actorUserId: string): Promise<RoleRequestDto[]> {
    const actor = await this.usuarios.buscar(actorUserId);
    if (!actor) {
      throw new Error('Usuario no encontrado.');
    }

    if (!organiza(actor)) {
      throw new Error('No tienes permisos para ver solicitudes de rol.');
    }

    return await this.solicitudes.pendientes();
  }

  async listAllRoleRequestsForUser(userId: string): Promise<RoleRequestDto[]> {
    return await this.solicitudes.deUsuario(userId);
  }

  async resolveRoleRequest(requestId: string, approve: boolean, actorUserId: string): Promise<{ message: string }> {
    const actor = await this.usuarios.buscar(actorUserId);
    if (!actor) {
      throw new Error('Actor no encontrado.');
    }

    if (!organiza(actor)) {
      throw new Error('No tienes permisos para resolver solicitudes de rol.');
    }

    const request = await this.solicitudes.buscar(requestId);
    if (!request) {
      throw new Error('Solicitud no encontrada.');
    }

    const resuelta = resolver(request, approve);
    if (approve) {
      const targetUser = await this.usuarios.buscar(request.userId);
      const roles = targetUser && rolesTrasAprobar(targetUser.roles, request.requestedRole);
      if (targetUser && roles) {
        await this.usuarios.actualizar({ ...targetUser, roles });
      }
    }

    await this.solicitudes.actualizar(resuelta);
    return { message: mensajeDeResolucion(approve) };
  }

  async listUsers(actorUserId: string): Promise<Partial<UserDto>[]> {
    const actor = await this.usuarios.buscar(actorUserId);
    if (!actor) {
      throw new Error('Actor no encontrado.');
    }

    if (!veLasCuentas(actor)) {
      throw new Error('No tienes permisos para listar usuarios.');
    }

    const allUsers = await this.usuarios.todos();
    return allUsers.map(cuentaPublica);
  }

  async updateUserRoles(targetUserId: string, newRoles: ('editor' | 'narrador' | 'admin')[], actorUserId: string): Promise<Partial<UserDto>> {
    const actor = await this.usuarios.buscar(actorUserId);
    if (!actor) {
      throw new Error('Actor no encontrado.');
    }

    const targetUser = await this.usuarios.buscar(targetUserId);
    if (!targetUser) {
      throw new Error('Usuario destino no encontrado.');
    }

    const problema = problemaAlCambiarRoles(actor, { actuales: targetUser.roles, nuevos: newRoles });
    if (problema) throw new Error(problema);

    targetUser.roles = newRoles;
    const updatedUser = await this.usuarios.actualizar(targetUser);
    
    return cuentaPublica(updatedUser);
  }
}
