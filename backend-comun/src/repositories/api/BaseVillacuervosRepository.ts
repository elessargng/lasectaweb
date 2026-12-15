import type { RolVillacuervosDto } from '../../dto/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '../../dto/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '../../dto/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '../../dto/villacuervos/TraduccionVillacuervosDto';
import { leerConfigVillacuervos, type ConfigVillacuervos } from '../../config/villacuervos';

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
  protected readonly baseUrl: string;
  /** La key para lo que la pide (publicar partidas); vacía si no está configurada. */
  protected readonly apiToken: string;
  private readonly cacheTTL = 24 * 60 * 60 * 1000; // 24 hours in ms

  constructor(config: ConfigVillacuervos = leerConfigVillacuervos()) {
    this.baseUrl = config.url;
    this.apiToken = config.token;
  }

  protected async getCachedOrFetch<T>(key: string, fetchFn: () => Promise<T>): Promise<T> {
    const cached = this.enCache<T>(key);
    if (cached) return cached.data;
    console.log(`[VillacuervosRepository] Cache MISS para: ${key}. Consultando API externa.`);
    const expiry = Date.now() + this.cacheTTL;
    const data = await fetchFn();
    cacheCompartida.set(key, { data, expiry });
    return data;
  }

  /** Lo que hay en la caché con esa clave, si no ha caducado. */
  private enCache<T>(key: string): CacheEntry<T> | null {
    const cached = cacheCompartida.get(key) as CacheEntry<T> | undefined;
    if (!cached || cached.expiry <= Date.now()) return null;
    console.log(`[VillacuervosRepository] Cache HIT para: ${key}`);
    return cached;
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
    if (new URL(url).hostname !== new URL(this.baseUrl).hostname) throw new Error(`Imagen fuera de Villacuervos: ${url}`);
    const response = await fetch(url);
    if (response.status === 404) return null;
    comprobarImagen(response, url);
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

/** Que la respuesta sea una imagen (si no, el error con el estado y el tipo que ha llegado). */
function comprobarImagen(response: Response, url: string): void {
  const tipo = response.headers.get('content-type') || '';
  if (!response.ok || !tipo.startsWith('image/')) {
    throw new Error(`Failed to fetch image from Villacuervos (${response.status} ${tipo}): ${url}`);
  }
}
