import { leerConfigSkins } from '../../config/skins';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { SkinDto } from '../../dto/skins/SkinDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';
import type { IArchivoSkinRepository } from '../../interfaces/repositories/skins/IArchivoSkinRepository';
import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import { SkinModel } from '../../models/skins/SkinModel';
import { cadenaDe, fusionar, mapearArchivos, SKIN_DE_SERIE, validarSkin, type SkinLeida } from '../../models/skins/skins';
import { ArchivoSkinCarpetaRepository } from '../../repositories/disco/skins/ArchivoSkinCarpetaRepository';
import { SkinCarpetaRepository } from '../../repositories/disco/skins/SkinCarpetaRepository';

/** Una skin como está guardada y comprobada. */
export interface Leida {
  carpeta: SkinGuardadaDto;
  leida: SkinLeida;
}

/** Una capa de las que se funden para montar una skin: lo suyo de cada una de la cadena, con rutas públicas. */
export interface CapaSkin {
  id: string;
  definicion: DefinicionSkinDto;
}

/**
 * Las skins tal como están guardadas, leídas y comprobadas, y cómo se monta cada
 * una con lo que hereda (clase común: la usan la gestión de las skins, SkinService,
 * y lo que se publica, CatalogoSkins). Solo lee.
 */
export class SkinsLeidas {
  private readonly skins: SkinModel;

  constructor(
    repositorio: ISkinRepository = new SkinCarpetaRepository(),
    archivos: IArchivoSkinRepository = new ArchivoSkinCarpetaRepository(),
    private readonly rutaPublica: string = leerConfigSkins().rutaPublica,
  ) {
    this.skins = new SkinModel(repositorio, archivos);
  }

  /** Todas, comprobadas (el contraste de cada una, sobre la paleta de la de serie). */
  async leidas(): Promise<Map<string, Leida>> {
    const carpetas = await this.skins.todas();
    const serie = carpetas.find((c) => c.id === SKIN_DE_SERIE);
    const leidaSerie = serie ? validarSkin(serie) : null;
    const base = leidaSerie && 'propia' in leidaSerie ? (leidaSerie.propia.paleta ?? {}) : {};
    return new Map(carpetas.map((c) => [c.id, { carpeta: c, leida: c === serie && leidaSerie ? leidaSerie : validarSkin(c, base) }]));
  }

  /** La ruta pública de un archivo (con su fecha: si cambia, se vuelve a pedir). */
  ruta(id: string, archivo: string, ms: number): string {
    return `${this.rutaPublica}/${id}/${archivo}?v=${Math.round(ms).toString(36)}`;
  }

  /** Lo suyo, con las rutas públicas de sus archivos. */
  conRutas(l: Leida): DefinicionSkinDto {
    if ('error' in l.leida) return {};
    return mapearArchivos(l.leida.propia, (v) => this.ruta(l.carpeta.id, v, l.carpeta.archivos[v] ?? 0));
  }

  /** De la de serie hasta ella (sus ids), o por qué no vale. */
  cadena(id: string, todas: Map<string, Leida>): string[] | { error: string } {
    return cadenaDe(id, (x) => (todas.has(x) ? todas.get(x)!.leida.cabecera.hereda : undefined));
  }

  /** Las capas que se funden para esa cadena (y la primera skin que no vale, si alguna). */
  capas(cadena: string[], todas: Map<string, Leida>): CapaSkin[] | { error: string } {
    const mala = cadena.map((x) => todas.get(x)!).find((l) => 'error' in l.leida);
    if (mala && 'error' in mala.leida) return { error: mala.carpeta.id === cadena[cadena.length - 1] ? mala.leida.error : `Hereda de «${mala.leida.cabecera.nombre}», que no vale: ${mala.leida.error}` };
    return cadena.map((x) => ({ id: x, definicion: this.conRutas(todas.get(x)!) }));
  }

  /** Como la ve la sala: lo suyo encima de lo heredado, sin lo de serie (la sala ya lo tiene). null si no vale o es la de serie. */
  paraLaSala(id: string, todas: Map<string, Leida>): SkinDto | null {
    const capas = id === SKIN_DE_SERIE ? null : this.capasSinSerie(id, todas);
    if (!capas) return null;
    const { carpeta, leida } = todas.get(id)!;
    const definicion = capas.reduce<DefinicionSkinDto>((d, c) => fusionar(d, c.definicion), {});
    return { id, nombre: leida.cabecera.nombre, publicada: leida.cabecera.publicada, actualizadaEn: carpeta.actualizadaEn, definicion };
  }

  /** Las capas de esa skin sin la de serie, o null si no vale (ella o alguna de las que hereda). */
  private capasSinSerie(id: string, todas: Map<string, Leida>): CapaSkin[] | null {
    const cadena = this.cadena(id, todas);
    if ('error' in cadena) return null;
    const capas = this.capas(cadena.filter((x) => x !== SKIN_DE_SERIE), todas);
    return 'error' in capas ? null : capas;
  }
}
