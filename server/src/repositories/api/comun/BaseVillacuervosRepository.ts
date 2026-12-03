import type { RolVillacuervosDto } from '../../../dto/comun/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '../../../dto/comun/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '../../../dto/comun/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '../../../dto/comun/villacuervos/TraduccionVillacuervosDto';

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

/** La caché es una para todo el servidor: cada servicio crea su repositorio, pero no se pide dos veces lo mismo. */
const cacheCompartida = new Map<string, CacheEntry<unknown>>();

/**
 * La base de los repositorios que leen de la API pública de Villacuervos
 * (villacuervos.es/api/public): la dirección, la key, la caché compartida y las
 * descargas de imágenes. Cada repositorio pide lo suyo.
 */
export abstract class BaseVillacuervosRepository {
  protected readonly baseUrl = 'https://villacuervos.es/api/public';
  private readonly cacheTTL = 24 * 60 * 60 * 1000; // 24 hours in ms

  protected get apiToken(): string {
    return process.env.VILLACUERVOS_API_TOKEN || '';
  }

  protected async getCachedOrFetch<T>(key: string, fetchFn: () => Promise<T>): Promise<T> {
    const cached = cacheCompartida.get(key) as CacheEntry<T> | undefined;
    const now = Date.now();
    if (cached && cached.expiry > now) {
      console.log(`[VillacuervosRepository] Cache HIT para: ${key}`);
      return cached.data;
    }
    console.log(`[VillacuervosRepository] Cache MISS para: ${key}. Consultando API externa.`);
    const data = await fetchFn();
    cacheCompartida.set(key, {
      data,
      expiry: now + this.cacheTTL
    });
    return data;
  }

  /** Un GET de la API pública (sin key): su JSON, o `error` con el motivo si no responde bien. */
  protected async leer<T>(url: string, error: string): Promise<T> {
    const response = await fetch(url, {
      headers: { accept: 'application/json' }
    });
    if (!response.ok) {
      throw new Error(`${error}: ${response.statusText}`);
    }
    return await response.json() as T;
  }

  /**
   * Descarga una imagen de Villacuervos (los iconos de los roles). null si no
   * existe (p. ej. un rol sin versión alternativa). Solo de su dominio, solo
   * imágenes y de un tamaño razonable.
   */
  protected async descargarImagen(url: string): Promise<Buffer | null> {
    if (new URL(url).hostname !== new URL(this.baseUrl).hostname) {
      throw new Error(`Imagen fuera de Villacuervos: ${url}`);
    }
    const response = await fetch(url);
    if (response.status === 404) return null;
    const tipo = response.headers.get('content-type') || '';
    if (!response.ok || !tipo.startsWith('image/')) {
      throw new Error(`Failed to fetch image from Villacuervos (${response.status} ${tipo}): ${url}`);
    }
    const datos = Buffer.from(await response.arrayBuffer());
    if (datos.length > 2 * 1024 * 1024) throw new Error(`Image too large: ${url}`);
    return datos;
  }

  /** La lista de roles, sin caché. */
  protected fetchRoles(): Promise<RolVillacuervosDto[]> {
    return this.leer(`${this.baseUrl}/roles/`, 'Failed to fetch roles from Villacuervos');
  }

  /** Las reglas del Djinn («jinxes»), sin caché. */
  protected fetchJinxes(): Promise<JinxVillacuervosDto[]> {
    return this.leer(`${this.baseUrl}/jinxes/`, 'Failed to fetch jinxes from Villacuervos');
  }

  /** Los paquetes de traducción, sin caché. */
  protected fetchTranslationPacks(): Promise<PaqueteVillacuervosDto[]> {
    return this.leer(`${this.baseUrl}/translations/`, 'Failed to fetch translation packs from Villacuervos');
  }

  /** Las traducciones de un paquete, sin caché. */
  protected fetchTranslationsBySlug(slug: string, genre: string, markedGenres: boolean): Promise<TraduccionVillacuervosDto[]> {
    const url = new URL(`${this.baseUrl}/translations/${encodeURIComponent(slug)}/`);
    url.searchParams.append('genre', genre);
    url.searchParams.append('marked_genres', markedGenres.toString());
    return this.leer(url.toString(), `Failed to fetch translations for pack '${slug}' from Villacuervos`);
  }
}
