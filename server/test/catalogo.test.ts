import { describe, expect, it, vi } from 'vitest';
import { falso } from './falso';
import { copiaVigente } from '../src/models/botc/catalogo/sincronizaciones';
import { archivoDeIcono, sinDatosDeSincronizacion } from '../src/models/botc/catalogo/iconos';
import { SincronizacionPersonajesService } from '../src/services/botc/catalogo/SincronizacionPersonajesService';
import { RegistroSincronizacionesService } from '../src/services/botc/catalogo/RegistroSincronizacionesService';
import { TraduccionService } from '../src/services/botc/catalogo/TraduccionService';
import { GuionService } from '../src/services/botc/catalogo/GuionService';
import type { FuentePersonajes } from '../src/services/botc/catalogo/FuentePersonajes';
import type { IPersonajeRepository } from '../src/interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { IIconoPersonajeRepository } from '../src/interfaces/repositories/botc/catalogo/IIconoPersonajeRepository';
import type { ISincronizacionRepository } from '../src/interfaces/repositories/botc/catalogo/ISincronizacionRepository';
import type { IIdiomaRepository } from '../src/interfaces/repositories/botc/catalogo/IIdiomaRepository';
import type { IDjinnRepository } from '../src/interfaces/repositories/botc/catalogo/IDjinnRepository';
import type { PersonajeDeFuenteDto } from '../src/dto/botc/catalogo/PersonajeDeFuenteDto';
import type { PersonajeGuardadoDto } from '../src/dto/botc/catalogo/PersonajeGuardadoDto';

const deFuente = (id: string, extra: Partial<PersonajeDeFuenteDto> = {}): PersonajeDeFuenteDto => ({
  id, nombre: id, tipo: 'demon', edicion: 'troublebrewing', habilidad: '', recordatorios: null, recordatoriosGlobales: null,
  primeraNoche: { orden: null, recordatorio: null }, otrasNoches: { orden: 3, recordatorio: null }, preparacion: false, especial: null,
  iconoOrigen: `https://fuente/iconos/${id}.webp`, iconoBuenoOrigen: `https://fuente/iconos/${id}.webp`, iconoMalvadoOrigen: null,
  ...extra,
});

describe('las reglas del catálogo (models/botc/catalogo)', () => {
  it('la copia vale mientras no pase su vigencia; si no hay copia, no vale', () => {
    const hace = (ms: number) => new Date(Date.now() - ms);
    expect(copiaVigente(hace(1000), 5000)).toBe(true);
    expect(copiaVigente(hace(9000), 5000)).toBe(false);
    expect(copiaVigente(null, 5000)).toBe(false);
  });

  it('la copia de un icono se llama como el personaje y su variante, con la extensión del original (o .png)', () => {
    expect(archivoDeIcono('imp', 'https://fuente/a/Imp.WEBP?v=2', '-malvado')).toBe('imp-malvado.webp');
    expect(archivoDeIcono('imp', 'https://fuente/a/imp', '')).toBe('imp.png');
  });

  it('el catálogo no enseña de dónde salieron los iconos ni cuándo', () => {
    const guardado: PersonajeGuardadoDto = { ...deFuente('imp'), icono: '/i.png', iconoBueno: null, iconoMalvado: null, sincronizadoEn: 'ayer' };
    expect(Object.keys(sinDatosDeSincronizacion(guardado))).not.toContain('iconoOrigen');
    expect(sinDatosDeSincronizacion(guardado)).not.toHaveProperty('sincronizadoEn');
  });
});

describe('SincronizacionPersonajesService', () => {
  /** Un catálogo y una carpeta de iconos en memoria. */
  function montar(personajes: PersonajeDeFuenteDto[], ultima: Date | null = null) {
    const guardados = new Map<string, PersonajeGuardadoDto>();
    const archivos = new Set<string>();
    const descargas: string[] = [];
    const fuente = falso<FuentePersonajes>({
      obtenerPersonajes: async () => personajes,
      descargarIcono: async (url) => (descargas.push(url), Buffer.from('png')),
    });
    const repositorio = falso<IPersonajeRepository>({
      listar: async () => [...guardados.values()],
      guardar: async (p) => void guardados.set(p.id, p),
      ultimaSincronizacion: async () => ultima,
    });
    const iconos = falso<IIconoPersonajeRepository>({
      existe: (a) => archivos.has(a),
      guardar: (a) => (archivos.add(a), `/uploads/personajes/${a}`),
    });
    return { servicio: new SincronizacionPersonajesService(fuente, repositorio, iconos), guardados, descargas };
  }

  it('copia los iconos una vez: el bueno, si es el mismo que el de por defecto, usa esa copia; y no los repite', async () => {
    const { servicio, guardados, descargas } = montar([deFuente('imp')]);

    expect(await servicio.sincronizar()).toEqual({ personajes: 1, iconosDescargados: 1 });
    expect(guardados.get('imp')).toMatchObject({ icono: '/uploads/personajes/imp.webp', iconoBueno: '/uploads/personajes/imp.webp', iconoMalvado: null });
    expect(await servicio.sincronizar()).toEqual({ personajes: 1, iconosDescargados: 0 });
    expect(descargas).toEqual(['https://fuente/iconos/imp.webp']);
  });

  it('si la copia está vigente no hace nada; si la fuente no devuelve nada, falla sin tocar el catálogo', async () => {
    const vigente = montar([deFuente('imp')], new Date());
    expect(await vigente.servicio.sincronizarSiCaducada(60_000)).toBeNull();

    const vacia = montar([]);
    await expect(vacia.servicio.sincronizar()).rejects.toThrow('la fuente no ha devuelto personajes');
    expect(vacia.guardados.size).toBe(0);
  });
});

describe('RegistroSincronizacionesService', () => {
  it('apunta los fallos con su causa y vuelve a lanzarlos; el estado enseña todas, también las que nunca se han hecho', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fallos: string[] = [];
    const registro = new RegistroSincronizacionesService(falso<ISincronizacionRepository>({
      registrarFallo: async (id, _fecha, error) => void fallos.push(`${id}: ${error}`),
      listar: async () => [{ id: 'djinn', ultimoIntento: 'hoy', ultimoExito: 'ayer', error: null }],
    }));
    const error = Object.assign(new Error('fetch failed'), { cause: { code: 'ENOTFOUND' } });

    await expect(registro.registrar('personajes', async () => { throw error; })).rejects.toBe(error);
    expect(fallos).toEqual(['personajes: fetch failed (ENOTFOUND)']);
    expect((await registro.estado()).map((e) => [e.id, e.ultimoExito])).toEqual([['personajes', null], ['traducciones', null], ['djinn', 'ayer']]);
    vi.restoreAllMocks();
  });
});

describe('TraduccionService y GuionService', () => {
  it('el original va primero y no tiene traducciones; un idioma que no existe da null', async () => {
    const servicio = new TraduccionService(
      falso<IIdiomaRepository>({ listar: async () => [{ id: 'ca', nombre: 'Català', codigo: 'ca', tieneGeneros: false }], buscar: async () => undefined }),
      falso({}),
    );
    expect((await servicio.disponibles()).map((i) => i.id)).toEqual(['en', 'ca']);
    expect(await servicio.deIdioma('en', 'masculino' as never)).toMatchObject({ idioma: { id: 'en' }, traducciones: [] });
    expect(await servicio.deIdioma('xx', 'masculino' as never)).toBeNull();
  });

  it('un guion importado trae sus personajes del catálogo, su orden de noche y las reglas del Djinn entre ellos', async () => {
    const guardado = (id: string, orden: number): PersonajeGuardadoDto => ({
      ...deFuente(id, { otrasNoches: { orden, recordatorio: null } }), icono: null, iconoBueno: null, iconoMalvado: null, sincronizadoEn: '',
    });
    const catalogo = [guardado('imp', 2), guardado('poisoner', 1)];
    const pares: string[][] = [];
    const servicio = new GuionService(
      falso<IPersonajeRepository>({ buscarPorIds: async (ids) => catalogo.filter((p) => ids.includes(p.id)), listar: async () => catalogo }),
      falso<IDjinnRepository>({ entrePersonajes: async (ids) => (pares.push(ids), []) }),
    );

    const guion = await servicio.importar(JSON.stringify([{ id: '_meta', name: 'Prueba' }, 'imp', 'poisoner', 'nadie']));
    expect(guion.personajes.map((p) => [p.id, p.conocido])).toEqual([['imp', true], ['poisoner', true], ['nadie', false]]);
    expect(guion.otrasNoches).toEqual(['poisoner', 'imp']);
    expect(pares).toEqual([['imp', 'poisoner', 'nadie']]);
  });
});
