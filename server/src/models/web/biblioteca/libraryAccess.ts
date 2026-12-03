import type { LibraryAccessLevel } from './library';
import type { LibrarySectionDto } from '../../../dto/web/biblioteca/LibrarySectionDto';
import { esAdmin } from '../usuarios/roles';

/**
 * Cualquier elemento de La Biblioteca (sección, documento o enlace) sobre el que
 * se puede evaluar el control de acceso.
 */
export interface AccessControlled {
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}

export interface AccessContext {
  isAuthenticated: boolean;
  isAdmin: boolean;
  roles: string[];
}

/**
 * Regla única de visibilidad para La Biblioteca. Los administradores siempre ven
 * todo; el resto depende del nivel de acceso del elemento.
 */
export function canAccess(target: AccessControlled, ctx: AccessContext): boolean {
  if (ctx.isAdmin) return true;

  const accessLevel = target.accessLevel || 'all';

  if (accessLevel === 'all') return true;

  if (accessLevel === 'registered') return ctx.isAuthenticated;

  if (accessLevel === 'roles') {
    if (!ctx.isAuthenticated) return false;
    const allowed = target.allowedRoles || [];
    return allowed.length === 0 || allowed.some(role => ctx.roles.includes(role));
  }

  return false;
}

/** Lo que puede ver quien tiene esos roles (sin roles: sin sesión). */
export function contextoDeAcceso(roles?: string[]): AccessContext {
  return {
    isAuthenticated: !!roles,
    isAdmin: esAdmin({ roles }),
    roles: roles || []
  };
}

/**
 * Las secciones visibles, en cascada restrictiva: una sección solo es visible si
 * ella y todos sus ancestros lo son.
 */
export function seccionesVisibles(sections: LibrarySectionDto[], ctx: AccessContext): Set<string> {
  const sectionById = new Map(sections.map(s => [s.id, s]));
  const visible = new Set<string>();
  const resolved = new Map<string, boolean>();

  const isVisible = (id: string, seen: Set<string>): boolean => {
    if (resolved.has(id)) return resolved.get(id)!;
    // Protección frente a ciclos de parentId en datos corruptos
    if (seen.has(id)) return false;
    seen.add(id);

    const section = sectionById.get(id);
    if (!section) return false;

    let result = canAccess(section, ctx);
    if (result && section.parentId && sectionById.has(section.parentId)) {
      result = isVisible(section.parentId, seen);
    }

    resolved.set(id, result);
    return result;
  };

  for (const sec of sections) {
    if (isVisible(sec.id, new Set())) {
      visible.add(sec.id);
    }
  }

  return visible;
}

/**
 * Normaliza los roles recibidos por la API: llegan como array (JSON) o como
 * cadena (multipart/form-data), y solo tienen sentido con accessLevel 'roles'.
 */
export function parseAllowedRoles(raw: unknown): string[] | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (Array.isArray(raw)) return raw.map(r => String(r).trim()).filter(Boolean);

  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(r => String(r).trim()).filter(Boolean);
    } catch {
      // No era JSON: interpretarlo como lista separada por comas
    }
    return raw.split(',').map(r => r.trim()).filter(Boolean);
  }

  return undefined;
}
