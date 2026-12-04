/** Los roles de una cuenta de la web. */
export type RolCuenta = 'editor' | 'narrador' | 'admin';

/** Una cuenta (o nadie) con sus roles. */
type ConRoles = { roles?: readonly string[] } | null | undefined;

export function tieneRol(cuenta: ConRoles, rol: RolCuenta): boolean {
  return !!cuenta?.roles?.includes(rol);
}

export function esAdmin(cuenta: ConRoles): boolean {
  return tieneRol(cuenta, 'admin');
}

export function esNarrador(cuenta: ConRoles): boolean {
  return tieneRol(cuenta, 'narrador');
}

/**
 * Quien organiza la comunidad: narradores y administración. Cambian y cancelan
 * cualquier ritual (los convoca cualquiera), borran fotos ajenas, resuelven las solicitudes de rol y cambian roles.
 */
export function organiza(cuenta: ConRoles): boolean {
  return esNarrador(cuenta) || esAdmin(cuenta);
}

/** Ven la lista de cuentas quienes organizan y quienes editan. */
export function veLasCuentas(cuenta: ConRoles): boolean {
  return organiza(cuenta) || tieneRol(cuenta, 'editor');
}

/** Reciben los avisos del vigilante de La Plaza: siempre quien administra, y quien los active. */
export function recibeAvisosDelVigilante(cuenta: ConRoles & { vigilanteAlerts?: boolean }): boolean {
  return !!cuenta?.vigilanteAlerts || esAdmin(cuenta);
}

/**
 * Si quien actúa puede dejar a otra cuenta con esos roles; si no, por qué.
 * Cambian roles quienes organizan, pero el de administración solo lo da o lo
 * quita quien administra.
 */
export function problemaAlCambiarRoles(
  actor: ConRoles,
  roles: { actuales: readonly string[]; nuevos: readonly string[] }
): string | null {
  if (!organiza(actor)) return 'No tienes permisos para modificar roles.';
  if (!esAdmin(actor) && roles.nuevos.includes('admin') !== roles.actuales.includes('admin')) {
    return 'Los Narradores no pueden asignar ni revocar el rol de Administrador.';
  }
  return null;
}
