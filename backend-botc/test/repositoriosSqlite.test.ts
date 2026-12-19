import { beforeEach, describe, expect, it } from 'vitest';
import { SqliteConexionBD } from '@lasecta/backend-comun/database/sqlite/SqliteConexionBD';
import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import { migracionesBotc } from '../src/database/sqlite/migraciones';
import { BolsasRecientesRepository } from '../src/repositories/sqlite/sala/BolsasRecientesRepository';
import { SalaConfiguracionRepository } from '../src/repositories/sqlite/sala/SalaConfiguracionRepository';
import { SalaRepository } from '../src/repositories/sqlite/sala/SalaRepository';
import { PartidaEnCursoRepository } from '../src/repositories/sqlite/sala/PartidaEnCursoRepository';
import { DjinnRepository } from '../src/repositories/sqlite/catalogo/DjinnRepository';
import { IdiomaRepository } from '../src/repositories/sqlite/catalogo/IdiomaRepository';
import { PersonajeRepository } from '../src/repositories/sqlite/catalogo/PersonajeRepository';
import { SincronizacionRepository } from '../src/repositories/sqlite/catalogo/SincronizacionRepository';
import { TraduccionRepository } from '../src/repositories/sqlite/catalogo/TraduccionRepository';
import { EstadisticasRepository } from '../src/repositories/sqlite/estadisticas/EstadisticasRepository';
import type { PersonajeGuardadoDto } from '../src/dto/catalogo/PersonajeGuardadoDto';
import type { PartidaTerminadaDto } from '../src/dto/estadisticas/PartidaTerminadaDto';

/**
 * Los repositorios de SQLite contra una base en memoria, migrada: lo que guardan es lo que
 * leen. Fija cómo se comportan para poder mover su SQL sin cambiar nada.
 */
let bd: IConexionBD;
beforeEach(() => {
  bd = new SqliteConexionBD(':memory:', migracionesBotc(null));
});

describe('repositorios de la sala', () => {
  it('bolsas recientes: la más reciente primero, y solo las últimas', async () => {
    const repo = new BolsasRecientesRepository(bd);
    await repo.apuntar('u1', ['imp', 'chef'], 2);
    await repo.apuntar('u1', ['baron'], 2);
    await repo.apuntar('u2', ['spy'], 2);
    await repo.apuntar('u1', ['drunk', 'monk'], 2);
    expect(await repo.de('u1', 5)).toEqual([['drunk', 'monk'], ['baron']]);
    expect(await repo.de('u2', 5)).toEqual([['spy']]);
    expect(await repo.de('u1', 1)).toEqual([['drunk', 'monk']]);
  });

  it('configuración: la actual se guarda y se sustituye; un JSON roto se lee como null', async () => {
    const repo = new SalaConfiguracionRepository(bd);
    expect(await repo.getActual('u1')).toBeNull();
    await repo.setActual('u1', '{"a":1}');
    await repo.setActual('u1', '{"a":2}');
    expect(await repo.getActual('u1')).toEqual({ a: 2 });
    await repo.setActual('u2', '{roto');
    expect(await repo.getActual('u2')).toBeNull();
  });

  it('perfiles: por nombre sin mayúsculas, se sustituyen por nombre y solo los borra su dueño', async () => {
    const repo = new SalaConfiguracionRepository(bd);
    await repo.guardarPerfil('u1', 'beta', '{"b":1}');
    await repo.guardarPerfil('u1', 'Alfa', '{"a":1}');
    await repo.guardarPerfil('u1', 'beta', '{"b":2}');
    await repo.guardarPerfil('u2', 'otro', '{}');
    const perfiles = await repo.listPerfiles('u1');
    expect(perfiles.map((p) => [p.nombre, p.datos])).toEqual([['Alfa', { a: 1 }], ['beta', { b: 2 }]]);
    expect(perfiles[0].actualizadoEn).toEqual(expect.any(String));
    expect(await repo.contarPerfiles('u1')).toBe(2);
    expect(await repo.existePerfil('u1', 'Alfa')).toBe(true);
    expect(await repo.existePerfil('u1', 'otro')).toBe(false);
    expect(await repo.borrarPerfil('u2', perfiles[0].id)).toBe(false);
    expect(await repo.borrarPerfil('u1', perfiles[0].id)).toBe(true);
    expect(await repo.contarPerfiles('u1')).toBe(1);
  });

  it('salas y su partida en curso', async () => {
    const salas = new SalaRepository(bd);
    const partidas = new PartidaEnCursoRepository(bd);
    await salas.crear({ nombre: 'b', creadaPor: 'u1', creada: '2026-12-02T00:00:00.000Z' });
    await salas.crear({ nombre: 'a', creadaPor: null, creada: '2026-12-01T00:00:00.000Z' });
    expect((await salas.todas()).map((s) => s.nombre)).toEqual(['a', 'b']);
    expect(await partidas.leer('a')).toBeNull();
    await partidas.guardar('a', { version: 3, datos: { asientos: [] } });
    expect(await partidas.leer('a')).toEqual({ version: 3, datos: { asientos: [] } });
    await partidas.guardar('nadie', { version: 1, datos: {} });
    expect(await partidas.leer('nadie')).toBeNull();
    await salas.borrar('a');
    expect((await salas.todas()).map((s) => s.nombre)).toEqual(['b']);
  });
});

const personaje = (id: string, cambios: Partial<PersonajeGuardadoDto> = {}): PersonajeGuardadoDto => ({
  id,
  nombre: id.toUpperCase(),
  tipo: 'townsfolk',
  edicion: 'tb',
  habilidad: `La de ${id}`,
  recordatorios: 'R1,R2',
  recordatoriosGlobales: null,
  primeraNoche: { orden: 3, recordatorio: 'Despierta' },
  otrasNoches: { orden: null, recordatorio: null },
  preparacion: false,
  especial: null,
  icono: `/iconos/${id}.webp`,
  iconoOrigen: 'https://fuente/x.png',
  iconoBueno: null,
  iconoBuenoOrigen: null,
  iconoMalvado: null,
  iconoMalvadoOrigen: null,
  sincronizadoEn: '2026-12-01T00:00:00.000Z',
  ...cambios,
});

describe('repositorios del catálogo', () => {
  it('personajes: se guardan, se actualizan y se buscan', async () => {
    const repo = new PersonajeRepository(bd);
    expect(await repo.ultimaSincronizacion()).toBeNull();
    await repo.guardar(personaje('imp', { tipo: 'demon', preparacion: true, sincronizadoEn: '2026-12-03T00:00:00.000Z' }));
    await repo.guardar(personaje('chef'));
    await repo.guardar(personaje('poppy', { edicion: 'snv' }));
    await repo.guardar(personaje('chef', { habilidad: 'Otra' }));
    expect(await repo.listar()).toEqual([
      personaje('chef', { habilidad: 'Otra' }),
      personaje('imp', { tipo: 'demon', preparacion: true, sincronizadoEn: '2026-12-03T00:00:00.000Z' }),
      personaje('poppy', { edicion: 'snv' }),
    ]);
    expect((await repo.buscarPorIds(['imp', 'poppy', 'nadie'])).map((p) => p.id).sort()).toEqual(['imp', 'poppy']);
    expect(await repo.buscarPorIds([])).toEqual([]);
    expect((await repo.listarPorEdicion('tb', ['demon'])).map((p) => p.id)).toEqual(['imp']);
    expect((await repo.listarPorEdicion('tb', ['townsfolk', 'demon'])).map((p) => p.id)).toEqual(['chef', 'imp']);
    expect(await repo.ultimaSincronizacion()).toEqual(new Date('2026-12-03T00:00:00.000Z'));
  });

  it('idiomas', async () => {
    const repo = new IdiomaRepository(bd);
    await repo.guardar({ id: 'ca', nombre: 'Català', codigo: 'ca', tieneGeneros: false }, '2026-12-01T00:00:00.000Z');
    await repo.guardar({ id: 'cg', nombre: 'Castelgard', codigo: 'es', tieneGeneros: true }, '2026-12-02T00:00:00.000Z');
    await repo.guardar({ id: 'ca', nombre: 'Catalán', codigo: 'ca', tieneGeneros: false }, '2026-12-01T00:00:00.000Z');
    expect(await repo.listar()).toEqual([
      { id: 'cg', nombre: 'Castelgard', codigo: 'es', tieneGeneros: true },
      { id: 'ca', nombre: 'Catalán', codigo: 'ca', tieneGeneros: false },
    ]);
    expect(await repo.buscar('cg')).toEqual({ id: 'cg', nombre: 'Castelgard', codigo: 'es', tieneGeneros: true });
    expect(await repo.buscar('nada')).toBeUndefined();
    expect(await repo.ultimaSincronizacion()).toEqual(new Date('2026-12-02T00:00:00.000Z'));
  });

  it('traducciones: las de un género o las únicas, y se sustituyen todas las de un idioma', async () => {
    const repo = new TraduccionRepository(bd);
    // Las traducciones van con su idioma (clave ajena)
    const idiomas = new IdiomaRepository(bd);
    await idiomas.guardar({ id: 'cg', nombre: 'Castelgard', codigo: 'es', tieneGeneros: true }, '2026-12-01');
    await idiomas.guardar({ id: 'ca', nombre: 'Català', codigo: 'ca', tieneGeneros: false }, '2026-12-01');
    const t = (personajeId: string, nombre: string) => ({
      personajeId,
      nombre,
      habilidad: null,
      recordatorios: null,
      recordatoriosGlobales: null,
      recordatorioPrimeraNoche: 'Primera',
      recordatorioOtrasNoches: null,
    });
    await repo.reemplazarDeIdioma('cg', [
      { genero: 'masculino', traducciones: [t('imp', 'Diablillo'), t('chef', 'Cocinero')] },
      { genero: 'femenino', traducciones: [t('chef', 'Cocinera')] },
    ]);
    await repo.reemplazarDeIdioma('ca', [{ genero: null, traducciones: [t('chef', 'Cuiner')] }]);
    expect(await repo.deIdioma('cg', 'femenino')).toEqual([t('chef', 'Cocinera')]);
    expect(await repo.deIdioma('cg', 'masculino')).toEqual([t('chef', 'Cocinero'), t('imp', 'Diablillo')]);
    expect(await repo.deIdioma('ca', 'femenino')).toEqual([t('chef', 'Cuiner')]);
    await repo.reemplazarDeIdioma('cg', [{ genero: 'masculino', traducciones: [t('imp', 'Imp')] }]);
    expect(await repo.deIdioma('cg', 'masculino')).toEqual([t('imp', 'Imp')]);
    expect(await repo.deIdioma('cg', 'femenino')).toEqual([]);
  });

  it('djinn: entre personajes, y se sustituyen todas (el par repetido, la primera)', async () => {
    const repo = new DjinnRepository(bd);
    expect(await repo.ultimaSincronizacion()).toBeNull();
    await repo.reemplazarTodas(
      [
        { personajes: ['imp', 'chef'], texto: 'Uno' },
        { personajes: ['imp', 'chef'], texto: 'Repetido' },
        { personajes: ['spy', 'imp'], texto: 'Dos' },
      ],
      '2026-12-05T00:00:00.000Z',
    );
    expect(await repo.entrePersonajes(['imp', 'chef'])).toEqual([{ personajes: ['imp', 'chef'], texto: 'Uno' }]);
    expect(await repo.entrePersonajes(['imp', 'chef', 'spy'])).toEqual([
      { personajes: ['imp', 'chef'], texto: 'Uno' },
      { personajes: ['spy', 'imp'], texto: 'Dos' },
    ]);
    expect(await repo.entrePersonajes(['imp'])).toEqual([]);
    expect(await repo.ultimaSincronizacion()).toEqual(new Date('2026-12-05T00:00:00.000Z'));
    await repo.reemplazarTodas([], '2026-12-06T00:00:00.000Z');
    expect(await repo.entrePersonajes(['imp', 'chef'])).toEqual([]);
  });

  it('sincronizaciones: el fallo no toca el último éxito, y el éxito borra el error', async () => {
    const repo = new SincronizacionRepository(bd);
    await repo.registrarExito('personajes', '2026-12-01');
    await repo.registrarFallo('personajes', '2026-12-02', 'Se cayó');
    await repo.registrarFallo('djinn', '2026-12-02', 'Nunca fue');
    expect(await repo.listar()).toEqual([
      { id: 'djinn', ultimoIntento: '2026-12-02', ultimoExito: null, error: 'Nunca fue' },
      { id: 'personajes', ultimoIntento: '2026-12-02', ultimoExito: '2026-12-01', error: 'Se cayó' },
    ]);
    await repo.registrarExito('personajes', '2026-12-03');
    expect((await repo.listar())[1]).toEqual({ id: 'personajes', ultimoIntento: '2026-12-03', ultimoExito: '2026-12-03', error: null });
  });
});

describe('estadísticas', () => {
  const asiento = { numero: 1, nombre: 'Ana', userId: 'u1', personaje: 'imp', ficha: null, alineamiento: 'malvado' as const, muerto: false };
  const registro = (cambios: Partial<PartidaTerminadaDto> = {}): PartidaTerminadaDto => ({
    id: 'p1',
    fecha: new Date('2026-12-01T20:00:00.000Z'),
    guion: 'Trouble Brewing',
    edicion: 'tb',
    ganador: 'malvado',
    dias: 3,
    causas: ['demonio'],
    jugadores: [
      {
        userId: 'u1',
        roles: ['imp'],
        rolFinal: 'imp',
        alineamientoInicial: 'malvado',
        alineamientoFinal: 'malvado',
        gano: true,
        vivo: null,
        causas: ['demonio'],
        nominaciones: 1,
        nominado: 0,
        votos: 2,
        ejecutado: 0,
      },
      {
        userId: 'u2',
        roles: ['chef', 'monk'],
        rolFinal: 'monk',
        alineamientoInicial: 'bueno',
        alineamientoFinal: 'bueno',
        gano: false,
        vivo: false,
        causas: [],
        nominaciones: 0,
        nominado: 1,
        votos: 1,
        ejecutado: 1,
      },
    ],
    narradores: ['n1'],
    mesa: [asiento],
    narradoresNombres: ['Narra'],
    npcs: [],
    votaciones: [],
    diario: [],
    ...cambios,
  });

  it('guarda una partida (y la sustituye si se vuelve a guardar) y la lee de cada forma', async () => {
    const repo = new EstadisticasRepository(bd);
    await repo.guardar(registro({ dias: 9 }));
    await repo.guardar(registro());
    await repo.guardar(registro({ id: 'p2', fecha: new Date('2026-12-02T20:00:00.000Z'), jugadores: [], narradores: ['u1'] }));

    const participaciones = await repo.participaciones('u2');
    expect(participaciones).toEqual([
      {
        partidaId: 'p1',
        fecha: '2026-12-01T20:00:00.000Z',
        guion: 'Trouble Brewing',
        edicion: 'tb',
        ganador: 'malvado',
        dias: 3,
        jugadores: 2,
        papel: 'jugador',
        roles: ['chef', 'monk'],
        rolFinal: 'monk',
        alineamientoInicial: 'bueno',
        alineamientoFinal: 'bueno',
        gano: false,
        vivo: false,
        causas: [],
        nominaciones: 0,
        nominado: 1,
        votos: 1,
        ejecutado: 1,
      },
    ]);
    expect((await repo.participaciones('u1')).map((p) => [p.partidaId, p.papel, p.vivo])).toEqual([
      ['p2', 'narrador', null],
      ['p1', 'jugador', null],
    ]);

    const historial = await repo.historial('u1');
    expect(historial.map((p) => p.partidaId)).toEqual(['p2', 'p1']);
    expect(historial[1]).toMatchObject({ dias: 3, causas: ['demonio'], mesa: [asiento], narradoresNombres: ['Narra'], npcs: [], votaciones: [], diario: [] });
    // Los participantes, sin un orden fijo
    expect(historial[1].participantes.map((p) => [p.userId, p.papel, p.gano]).sort()).toEqual([
      ['n1', 'narrador', null],
      ['u1', 'jugador', true],
      ['u2', 'jugador', false],
    ]);
    expect(await repo.historial('nadie')).toEqual([]);

    expect(await repo.contarPartidas('u1')).toBe(1);
    expect((await repo.jugadores()).sort((a, b) => a.userId.localeCompare(b.userId))).toEqual([
      { userId: 'n1', partidas: 1 },
      { userId: 'u1', partidas: 2 },
      { userId: 'u2', partidas: 1 },
    ]);
  });

  it('las partidas de antes de guardar la mesa y el diario se leen con null', async () => {
    const repo = new EstadisticasRepository(bd);
    await repo.guardar(registro());
    await bd.ejecutar('UPDATE sala_partidas SET mesa = NULL, diario = NULL, votaciones = NULL');
    const [partida] = await repo.historial('u1');
    expect(partida).toMatchObject({ mesa: null, diario: null, votaciones: null, narradoresNombres: ['Narra'] });
  });
});
