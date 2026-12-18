import { urlApiWeb } from '../../../config/web';
import type { ICuentaRepository } from '../../../interfaces/repositories/cuentas/ICuentaRepository';
import type { CuentaDto } from '../../../dto/cuentas/CuentaDto';

/** Lo que se recuerda una cuenta (o que no existe) antes de volver a pedirla. */
export const CUENTA_VIGENTE_MS = 60_000;
/** Las que se piden de una vez, como mucho (lo que acepta la web). */
const POR_PETICION = 200;

/**
 * Las cuentas, de la API de la web (`GET /usuarios/perfiles?ids=…`, lo público de
 * cada una). Se recuerdan un minuto, también las que no existen: el nombre y el
 * avatar casi no cambian, y así una partida no pide lo mismo a cada momento. Los
 * roles, no: se piden cada vez con el token de quien pide (`GET /auth/profile`).
 */
export class CuentaRepository implements ICuentaRepository {
  private readonly recordadas = new Map<string, { cuenta: CuentaDto | null; hasta: number }>();

  constructor(
    private readonly url: string = urlApiWeb(),
    private readonly hacerFetch: typeof fetch = fetch,
    private readonly ahora: () => number = Date.now,
  ) {}

  async perfiles(ids: readonly string[]): Promise<CuentaDto[]> {
    const ahora = this.ahora();
    const unicos = [...new Set(ids)];
    await this.recordar(unicos.filter((id) => (this.recordadas.get(id)?.hasta ?? 0) <= ahora), ahora);
    return unicos.flatMap((id) => this.recordadas.get(id)?.cuenta ?? []);
  }

  async roles(token: string): Promise<string[] | null> {
    if (!token) return null;
    const respuesta = await this.hacerFetch(`${this.url}/auth/profile`, { headers: { Authorization: `Bearer ${token}` } });
    // Sin sesión válida (401) o sin cuenta (404): no tiene roles
    if (respuesta.status === 401 || respuesta.status === 404) return null;
    if (!respuesta.ok) throw new Error(`La web no da los roles (${respuesta.status}).`);
    const { roles } = (await respuesta.json()) as { roles?: unknown };
    return Array.isArray(roles) ? roles.filter((r): r is string => typeof r === 'string') : [];
  }

  /** Pide esas (por tandas) y las recuerda, también las que no existen. */
  private async recordar(faltan: string[], ahora: number): Promise<void> {
    for (let i = 0; i < faltan.length; i += POR_PETICION) {
      const tanda = faltan.slice(i, i + POR_PETICION);
      const llegan = await this.pedir(tanda);
      for (const id of tanda) this.recordadas.set(id, { cuenta: llegan.get(id) ?? null, hasta: ahora + CUENTA_VIGENTE_MS });
    }
  }

  private async pedir(ids: string[]): Promise<Map<string, CuentaDto>> {
    const respuesta = await this.hacerFetch(`${this.url}/usuarios/perfiles?ids=${ids.map(encodeURIComponent).join(',')}`);
    if (!respuesta.ok) throw new Error(`La web no da las cuentas (${respuesta.status}).`);
    return new Map(((await respuesta.json()) as CuentaDto[]).map((p) => [p.userId, cuentaDe(p)]));
  }
}

/** Lo que se queda de cada cuenta que da la web. */
function cuentaDe({ userId, username, profilePicture, estadisticasPublicas }: CuentaDto): CuentaDto {
  return { userId, username, profilePicture: profilePicture ?? null, estadisticasPublicas: !!estadisticasPublicas };
}
