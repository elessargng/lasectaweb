import type { UserDto } from '../../dto/usuarios/UserDto';
import type { PerfilPublicoDto } from '../../dto/usuarios/PerfilPublicoDto';

/** Duración del token de sesión: un día por defecto, 30 con «Recordarme». */
export const SESSION_TTL = '1d' as const;
export const SESSION_REMEMBER_TTL = '30d' as const;

/**
 * Cuánto vale el enlace de confirmación. Pasado el plazo la cuenta sin
 * confirmar se borra y su nombre de usuario vuelve a estar libre.
 */
export const CONFIRMATION_TTL_MS = 24 * 60 * 60 * 1000;

/** Cuánto vale el enlace para restablecer la contraseña. */
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

/** Respuesta a una petición de recuperación, exista o no el correo (para no desvelar quién está registrado). */
export const PASSWORD_RESET_REQUESTED_MESSAGE =
  'Si ese correo pertenece a alguna cuenta, recibirás en unos minutos un enlace para elegir una contraseña nueva.';

/** Campos del perfil que cada persona puede cambiar por sí misma. */
export const PROFILE_EDITABLE_FIELDS = [
  'realName',
  'botcUsername',
  'email',
  'telegramUsername',
  'profilePicture',
  'vigilanteAlerts',
  'estadisticasPublicas'
] as const;

/**
 * «Recordarme» alarga la sesión; sin marcarla, dura un día (y el cliente la
 * guarda solo mientras el navegador siga abierto).
 */
export function duracionDeSesion(recordar: boolean): typeof SESSION_TTL | typeof SESSION_REMEMBER_TTL {
  return recordar ? SESSION_REMEMBER_TTL : SESSION_TTL;
}

/** El usuario sin contraseña ni tokens: lo único que puede salir del servidor. */
export function cuentaPublica(user: UserDto): Partial<UserDto> {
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

/**
 * Lo que cualquiera puede ver de una cuenta (su perfil para los demás, y lo que pide
 * Clocktower online de quien juega): nada de correo ni datos personales.
 */
export function perfilPublico(user: UserDto): PerfilPublicoDto {
  return {
    userId: user.id,
    username: user.username,
    profilePicture: user.profilePicture ?? null,
    createdAt: user.createdAt.toISOString(),
    estadisticasPublicas: !!user.estadisticasPublicas,
  };
}

/** Los perfiles que se piden de una vez, como mucho. */
export const MAX_PERFILES = 200;

/** Los ids de una lista separada por comas (sin repetir, como mucho MAX_PERFILES). */
export function idsDePerfiles(lista: unknown): string[] {
  if (typeof lista !== 'string') return [];
  return [...new Set(lista.split(',').map((id) => id.trim()).filter(Boolean))].slice(0, MAX_PERFILES);
}

/** Una cuenta recién registrada: sin confirmar (hasta que caduque el enlace) y sin roles. */
export function cuentaNueva(
  datos: Omit<UserDto, 'id' | 'passwordHash' | 'createdAt' | 'isConfirmed' | 'confirmationToken' | 'confirmationTokenExpires' | 'roles'>,
  nueva: { id: string; profilePicture: string; passwordHash: string; confirmationToken: string; ahora: number }
): UserDto {
  return {
    ...datos,
    profilePicture: nueva.profilePicture,
    id: nueva.id,
    passwordHash: nueva.passwordHash,
    isConfirmed: false,
    confirmationToken: nueva.confirmationToken,
    confirmationTokenExpires: new Date(nueva.ahora + CONFIRMATION_TTL_MS),
    roles: [], // Adepto base sin roles específicos
    createdAt: new Date(nueva.ahora)
  };
}

/** Lo que se sabe de la cuenta de administración inicial (lo da el entorno). */
interface Administrador {
  username: string;
  email: string;
  realName: string;
}

/** La cuenta de administración inicial, nueva: confirmada y con el rol de administración. */
export function administradorNuevo(admin: Administrador, passwordHash: string, ahora: number): UserDto {
  return {
    id: 'admin-' + ahora,
    username: admin.username,
    realName: admin.realName,
    botcUsername: '',
    email: admin.email,
    telegramUsername: '',
    passwordHash,
    profilePicture: '/avatar.png',
    isConfirmed: true,
    roles: ['admin'],
    createdAt: new Date(ahora),
  };
}

/** La cuenta de administración inicial que ya existía, al día con el entorno (y solo con el rol de administración). */
export function administradorAlDia(existente: UserDto, admin: Administrador, passwordHash: string): UserDto {
  return { ...existente, passwordHash, email: admin.email, realName: admin.realName, isConfirmed: true, roles: ['admin'] };
}

/** Por qué no puede entrar una cuenta con la contraseña ya comprobada, o null si puede. */
export function problemaAlEntrar(user: UserDto): string | null {
  return user.isConfirmed ? null : 'Por favor, confirma tu correo electrónico antes de iniciar sesión.';
}

/** Qué hacer con un enlace de confirmación: ya estaba confirmada, ha caducado o se confirma. */
export function confirmacion(user: UserDto, ahora: Date): 'ya' | 'caducada' | 'confirmar' {
  if (user.isConfirmed) return 'ya';
  if (user.confirmationTokenExpires && user.confirmationTokenExpires < ahora) return 'caducada';
  return 'confirmar';
}

/** Si el enlace para restablecer la contraseña de esa cuenta (si la hay) sigue valiendo. */
export function enlaceDeRestablecerVale(user: UserDto | undefined, ahora: Date): user is UserDto {
  return !!user && !!user.passwordResetExpires && user.passwordResetExpires >= ahora;
}

/**
 * Los cambios que cada cual puede hacer en su propio perfil. Mezclar el cuerpo de
 * la petición tal cual permitía cambiarse los roles (y hacerse admin) o darse por
 * confirmado con un simple PUT. La foto, si es una imagen, la guarda el servicio.
 */
export function cambiosDePerfil(updateData: Partial<UserDto>): Partial<UserDto> {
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
  return editable;
}
