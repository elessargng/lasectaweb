import type { PersonajeDto } from '../src/dto/catalogo/PersonajeDto';
import { PREDETERMINADOS, entradasDelPredeterminado, guionesPredeterminados, resolverGuion } from '../src/models/catalogo/guiones';
import { puedeVerEstadisticas } from '../src/models/estadisticas/estadisticas';
import { describe, expect, it, vi } from 'vitest';
import { falso } from '@lasecta/backend-comun/pruebas/falso';
import { copiaVigente } from '../src/models/catalogo/sincronizaciones';
import { archivoDeIcono, sinDatosDeSincronizacion } from '../src/models/catalogo/iconos';
import { SincronizacionCatalogoService } from '../src/services/catalogo/SincronizacionCatalogoService';
import { TraduccionService } from '../src/services/catalogo/TraduccionService';
import { ResolutorGuiones } from '../src/services/catalogo/ResolutorGuiones';
import type { IFuentePersonajesRepository } from '../src/interfaces/repositories/catalogo/IFuentePersonajesRepository';
import type { IPersonajeRepository } from '../src/interfaces/repositories/catalogo/IPersonajeRepository';
import type { IIconoPersonajeRepository } from '../src/interfaces/repositories/catalogo/IIconoPersonajeRepository';
import type { ISincronizacionRepository } from '../src/interfaces/repositories/catalogo/ISincronizacionRepository';
import type { IIdiomaRepository } from '../src/interfaces/repositories/catalogo/IIdiomaRepository';
import type { IDjinnRepository } from '../src/interfaces/repositories/catalogo/IDjinnRepository';
import type { PersonajeDeFuenteDto } from '../src/dto/catalogo/PersonajeDeFuenteDto';
import type { PersonajeGuardadoDto } from '../src/dto/catalogo/PersonajeGuardadoDto';
import { personajeDesdeVillacuervos } from '../src/repositories/api/catalogo/VillacuervosPersonajesRepository';
import { idiomaDesdeVillacuervos, traduccionDesdeVillacuervos } from '../src/repositories/api/catalogo/VillacuervosTraduccionesRepository';
import { reglaDesdeVillacuervos } from '../src/repositories/api/catalogo/VillacuervosDjinnRepository';
import { ESPANOL_LA_SECTA, INGLES_LA_SECTA, conNombresDeLaSecta, reglaConNombresDeLaSecta, sustituidor } from '../src/models/catalogo/versionesLaSecta';
import type { IFuenteTraduccionesRepository } from '../src/interfaces/repositories/catalogo/IFuenteTraduccionesRepository';
import type { ITraduccionRepository } from '../src/interfaces/repositories/catalogo/ITraduccionRepository';
import type { TraduccionPersonajeDto } from '../src/dto/catalogo/TraduccionPersonajeDto';
import type { VarianteTraduccionesDto } from '../src/dto/catalogo/VarianteTraduccionesDto';

const deFuente = (id: string, extra: Partial<PersonajeDeFuenteDto> = {}): PersonajeDeFuenteDto => ({
  id, nombre: id, tipo: 'demon', edicion: 'troublebrewing', habilidad: '', recordatorios: null, recordatoriosGlobales: null,
  primeraNoche: { orden: null, recordatorio: null }, otrasNoches: { orden: 3, recordatorio: null }, preparacion: false, especial: null,
  iconoOrigen: `https://fuente/iconos/${id}.webp`, iconoBuenoOrigen: `https://fuente/iconos/${id}.webp`, iconoMalvadoOrigen: null,
  ...extra,
});

describe('las reglas del catálogo (models/catalogo)', () => {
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

describe('las versiones de La Secta (models/catalogo/versionesLaSecta)', () => {
  const traduccion = (personajeId: string, nombre: string, habilidad: string | null): TraduccionPersonajeDto => ({
    personajeId, nombre, habilidad, recordatorios: null, recordatoriosGlobales: null, recordatorioPrimeraNoche: null, recordatorioOtrasNoches: null,
  });

  it('cambia el nombre del personaje y donde lo citen otros textos; lo demás se queda igual', () => {
    const base = [traduccion('fanggu', 'Fang Gu', 'Se convierte en el nuevo Fang Gu.'), traduccion('imp', 'Diablillo', null)];
    expect(conNombresDeLaSecta(base, ESPANOL_LA_SECTA)).toEqual([traduccion('fanggu', 'Frank Furt', 'Se convierte en el nuevo Frank Furt.'), traduccion('imp', 'Diablillo', null)]);
  });

  it('solo palabras enteras, con sus mayúsculas, y los nombres largos antes que los cortos', () => {
    const es = sustituidor(ESPANOL_LA_SECTA.nombres);
    const en = sustituidor(INGLES_LA_SECTA.nombres);
    expect(en('The Po and the Poisoner; during a riot, Riot wins.')).toBe('The Capo and the Poisoner; during a riot, Rite wins.');
    expect(en("Lil' Monsta, Lil’ Monsta, Lord of Typhon, Tor")).toBe('Monster, Monster, Bull, Thor');
    expect(es('El Pequeño Monstruo y el Señor de Typhon; un gorro Ug del Dios de Ug')).toBe('El Monstruito y el Torito; un gorro Ug del Señor de la guerra');
  });

  it('cada versión tiene sus nombres donde la base difiere; las reglas del Djinn, los de la versión en inglés', () => {
    expect([sustituidor(ESPANOL_LA_SECTA.nombres)('Riot'), sustituidor(INGLES_LA_SECTA.nombres)('Riot')]).toEqual(['Rito', 'Rite']);
    const regla = { personajeA: 'pithag', personajeB: 'damsel', texto: 'If a Pit-Hag creates a Damsel…' };
    expect(reglaConNombresDeLaSecta(regla)).toEqual({ ...regla, texto: 'If a Quin-quij creates a Damsel…' });
  });
});

describe('lo que llega de Villacuervos, en nuestro formato (repositories/api/catalogo)', () => {
  it('un rol: el id del catálogo y sus iconos bueno y malvado según el tipo; sin tipo conocido no sirve', () => {
    const rol = {
      key: 'Imp', name: 'Imp', type: 'demon', edition: 'tb', ability: 'Mata', reminders: null, global_reminders: null,
      first_night: null, other_nights: 'Despierta', first_night_order: null, other_nights_order: 30, setup: false, special: null,
      image: 'https://villacuervos.es/media/demon/imp.png',
    };
    expect(personajeDesdeVillacuervos(rol)).toMatchObject({
      id: 'imp', tipo: 'demon', otrasNoches: { orden: 30, recordatorio: 'Despierta' },
      iconoBuenoOrigen: 'https://villacuervos.es/media/demon/alt/imp.png', iconoMalvadoOrigen: 'https://villacuervos.es/media/demon/imp.png',
    });
    expect(personajeDesdeVillacuervos({ ...rol, type: 'otro' })).toBeNull();
  });

  it('un idioma con su código corto; una traducción vacía no cuenta; un jinx necesita dos personajes distintos', () => {
    expect(idiomaDesdeVillacuervos({ slug: 'es', name: ' Español ', language: 'spa', has_genres: true })).toEqual({ id: 'es', nombre: 'Español', codigo: 'es', tieneGeneros: true });
    const vacia = { role: 'imp', name: ' ', ability: '', reminders: null, global_reminders: null, first_night: null, other_nights: null };
    expect(traduccionDesdeVillacuervos(vacia)).toBeNull();
    expect(traduccionDesdeVillacuervos({ ...vacia, name: 'Diablillo' })).toMatchObject({ personajeId: 'imp', nombre: 'Diablillo', habilidad: null });
    expect(reglaDesdeVillacuervos({ first_role: 'Imp', second_role: 'imp', text: 'x' })).toBeNull();
  });
});

describe('SincronizacionCatalogoService', () => {
  /** Un catálogo, una carpeta de iconos y un registro de sincronizaciones en memoria. */
  function montar(personajes: PersonajeDeFuenteDto[], ultima: Date | null = null) {
    const guardados = new Map<string, PersonajeGuardadoDto>();
    const archivos = new Set<string>();
    const descargas: string[] = [];
    const apuntes: string[] = [];
    const fuentePersonajes = falso<IFuentePersonajesRepository>({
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
    const registro = falso<ISincronizacionRepository>({
      registrarExito: async (id) => void apuntes.push(`${id}: bien`),
      registrarFallo: async (id, _fecha, error) => void apuntes.push(`${id}: ${error}`),
      listar: async () => [{ id: 'djinn', ultimoIntento: 'hoy', ultimoExito: 'ayer', error: null }],
    });
    const servicio = new SincronizacionCatalogoService({ fuentePersonajes, personajes: repositorio, iconos, registro, ...sinLoDemas });
    return { servicio, guardados, descargas, apuntes };
  }
  /** Lo que estas pruebas no usan: si se llama, el falso lo dice. */
  const sinLoDemas = { fuenteTraducciones: falso({}), fuenteDjinn: falso({}), idiomas: falso({}), traducciones: falso({}), djinn: falso({}), pausaEntrePeticionesMs: 0 };

  it('copia los iconos una vez: el bueno, si es el mismo que el de por defecto, usa esa copia; y no los repite', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const { servicio, guardados, descargas, apuntes } = montar([deFuente('imp')]);

    await servicio.sincronizar(false, ['personajes']);
    expect(guardados.get('imp')).toMatchObject({ icono: '/uploads/personajes/imp.webp', iconoBueno: '/uploads/personajes/imp.webp', iconoMalvado: null });
    await servicio.sincronizar(false, ['personajes']);
    expect(descargas).toEqual(['https://fuente/iconos/imp.webp']);
    expect(apuntes).toEqual(['personajes: bien', 'personajes: bien']);
    vi.restoreAllMocks();
  });

  it('si la copia está vigente no hace nada; si la fuente no devuelve nada, apunta el fallo sin tocar el catálogo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const vigente = montar([deFuente('imp')], new Date());
    await vigente.servicio.sincronizar(true, ['personajes']);
    expect([vigente.guardados.size, vigente.apuntes]).toEqual([0, []]);

    const vacia = montar([]);
    await vacia.servicio.sincronizar(false, ['personajes']);
    expect(vacia.apuntes).toEqual(['personajes: la fuente no ha devuelto personajes']);
    expect(vacia.guardados.size).toBe(0);
    vi.restoreAllMocks();
  });

  it('un fallo se apunta con su causa y no para las demás; el estado enseña todas, también las que nunca se han hecho', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servicio, apuntes } = montar([]);
    const error = Object.assign(new Error('fetch failed'), { cause: { code: 'ENOTFOUND' } });
    const sinRed = new SincronizacionCatalogoService({
      ...sinLoDemas,
      fuentePersonajes: falso<IFuentePersonajesRepository>({ obtenerPersonajes: async () => { throw error; } }),
      personajes: falso({}),
      iconos: falso({}),
      registro: falso<ISincronizacionRepository>({ registrarFallo: async (id, _fecha, e) => void apuntes.push(`${id}: ${e}`) }),
    });

    await sinRed.sincronizar(false, ['personajes', 'djinn']);
    expect(apuntes).toEqual(['personajes: fetch failed (ENOTFOUND)', 'djinn: El falso no tiene obtenerReglas']);
    expect((await servicio.estado()).map((e) => [e.id, e.ultimoExito])).toEqual([['personajes', null], ['traducciones', null], ['djinn', 'ayer']]);
    vi.restoreAllMocks();
  });
});

describe('TraduccionService y ResolutorGuiones', () => {
  it('las traducciones son las dos versiones de La Secta: la del catálogo y la del paquete en español, con sus nombres', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const guardadas = new Map<string, VarianteTraduccionesDto[]>();
    const pedidos: string[] = [];
    const servicio = new SincronizacionCatalogoService({
      fuentePersonajes: falso({}), fuenteDjinn: falso({}), iconos: falso({}), djinn: falso({}), pausaEntrePeticionesMs: 0,
      fuenteTraducciones: falso<IFuenteTraduccionesRepository>({
        obtenerTraducciones: async (id) => { pedidos.push(id); return [{ ...traduccionDesdeVillacuervos({ role: 'po', name: 'Po', ability: 'El Po mata.' } as never)! }]; },
      }),
      personajes: falso<IPersonajeRepository>({ listar: async () => [{ ...deFuente('po', { nombre: 'Po', habilidad: 'The Po kills.' }), icono: null, iconoBueno: null, iconoMalvado: null, sincronizadoEn: 'hoy' }] }),
      idiomas: falso<IIdiomaRepository>({ guardar: async () => {} }),
      traducciones: falso<ITraduccionRepository>({ reemplazarDeIdioma: async (id, variantes) => void guardadas.set(id, variantes) }),
      registro: falso<ISincronizacionRepository>({ registrarExito: async () => {} }),
    });

    await servicio.sincronizar(false, ['traducciones']);
    expect(pedidos).toEqual(['bumble3ee']);
    // El paquete de la fuente también se guarda, tal cual: es la base de las traducciones que sube cada uno
    expect([...guardadas.keys()]).toEqual(['bumble3ee', 'lasecta-es', 'lasecta-en']);
    expect(guardadas.get('bumble3ee')![0].traducciones[0]).toMatchObject({ nombre: 'Po', habilidad: 'El Po mata.' });
    expect(guardadas.get('lasecta-es')![0]).toMatchObject({ genero: null, traducciones: [{ personajeId: 'po', nombre: 'Capo', habilidad: 'El Capo mata.' }] });
    expect(guardadas.get('lasecta-en')![0].traducciones[0]).toMatchObject({ nombre: 'Capo', habilidad: 'The Capo kills.' });
    vi.restoreAllMocks();
  });

  it('se ofrecen las dos versiones de La Secta, la española primero; el original no tiene traducciones y un idioma que no existe da null', async () => {
    const servicio = new TraduccionService(falso<IIdiomaRepository>({ buscar: async () => undefined }), falso({}));
    expect((await servicio.disponibles()).map((i) => i.id)).toEqual(['lasecta-es', 'lasecta-en']);
    expect(await servicio.deIdioma('en', 'masculino')).toMatchObject({ idioma: { id: 'en' }, traducciones: [] });
    expect(await servicio.deIdioma('xx', 'masculino')).toBeNull();
  });

  it('un guion importado trae sus personajes del catálogo, su orden de noche y las reglas del Djinn entre ellos', async () => {
    const guardado = (id: string, orden: number): PersonajeGuardadoDto => ({
      ...deFuente(id, { otrasNoches: { orden, recordatorio: null } }), icono: null, iconoBueno: null, iconoMalvado: null, sincronizadoEn: '',
    });
    const catalogo = [guardado('imp', 2), guardado('poisoner', 1)];
    const pares: string[][] = [];
    const servicio = new ResolutorGuiones(
      falso<IPersonajeRepository>({ buscarPorIds: async (ids) => catalogo.filter((p) => ids.includes(p.id)), listar: async () => catalogo }),
      falso<IDjinnRepository>({ entrePersonajes: async (ids) => (pares.push(ids), []) }),
    );

    const guion = await servicio.importar(JSON.stringify([{ id: '_meta', name: 'Prueba' }, 'imp', 'poisoner', 'nadie']));
    expect(guion.personajes.map((p) => [p.id, p.conocido])).toEqual([['imp', true], ['poisoner', true], ['nadie', false]]);
    expect(guion.otrasNoches).toEqual(['poisoner', 'imp']);
    expect(pares).toEqual([['imp', 'poisoner', 'nadie']]);
  });
});

describe('los guiones y las estadísticas (models/catalogo/guiones, models/estadisticas)', () => {
  it('un guion por defecto de lista fija lleva sus personajes en su orden', () => {
    const ngj = PREDETERMINADOS.find((g) => g.id === 'nogreaterjoy')!;
    const encontrados = ['imp', 'investigator', 'baron'].map((id) => ({ id }) as PersonajeDto);
    expect(entradasDelPredeterminado(ngj, encontrados)).toEqual(['investigator', 'baron', 'imp']);
    expect(guionesPredeterminados().map((g) => g.id)).toEqual(['troublebrewing', 'badmoonrising', 'sectsviolets', 'nogreaterjoy']);
  });

  it('un personaje que no está en el catálogo se resuelve como desconocido y sin orden de noche', () => {
    const r = resolverGuion({ nombre: 'G', autor: '', entradas: ['nadie'], bootlegger: [], fondo: null }, null, { delCatalogo: new Map(), catalogo: [], djinn: [] });
    expect(r.personajes[0]).toMatchObject({ id: 'nadie', tipo: 'desconocido', conocido: false });
    expect(r.primeraNoche).toEqual([]);
  });

  it('las estadísticas propias se ven siempre; las de otro, si son públicas', () => {
    expect(puedeVerEstadisticas(false, 'ana', 'ana')).toBe(true);
    expect(puedeVerEstadisticas(false, 'ana', 'bea')).toBe(false);
    expect(puedeVerEstadisticas(true, 'ana', null)).toBe(true);
  });
});
