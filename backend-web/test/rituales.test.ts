import { describe, expect, it } from 'vitest';
import { comprobarIntervalo, listasDeInscripcion, modoDeAsistencia, partidaAjena } from '../src/models/rituales/agenda';
import { comprobarRitual, publicacionEnVillacuervos, textoLimpio } from '../src/models/rituales/convocatoria';
import { noApuntado, repeticionAApuntarse, yaApuntado } from '../src/models/rituales/inscripcion';
import { comprobarCupoDeFotos, comprobarEventoConFotos, puedeBorrarFoto, repeticionDeLasFotos } from '../src/models/rituales/fotos';
import { admiteFotos } from '../src/models/rituales/rituals';
import type { RitualDto } from '../src/dto/rituales/RitualDto';
import type { RitualPhotoDto } from '../src/dto/rituales/RitualPhotoDto';

const ritual = (extra: Partial<RitualDto> = {}): RitualDto => ({
  id: 'r', type: 'partida_presencial', title: 'P', startsAt: '2030-01-12T18:00:00Z', status: 'programado',
  createdBy: 'n', createdAt: '', source: 'secta', ...extra
});
const AHORA = Date.parse('2030-01-10T12:00:00Z');

describe('la agenda de rituales (models/rituales)', () => {
  it('el intervalo tiene que valer y no pasar de 120 días', () => {
    expect(comprobarIntervalo('2030-01-01', '2030-02-01')).toEqual({ desde: '2030-01-01T00:00:00.000Z', hasta: '2030-02-01T00:00:00.000Z' });
    expect(() => comprobarIntervalo('2030-02-01', '2030-01-01')).toThrow('no es válido');
    expect(() => comprobarIntervalo('2030-01-01', '2030-06-01')).toThrow('120 días');
  });

  it('en las online de aquí se inscribe uno; en las publicadas en Villacuervos, allí, salvo que se lleve aquí', () => {
    expect(modoDeAsistencia(ritual({ type: 'partida_online' }))).toBe('inscripcion');
    expect(modoDeAsistencia(ritual({ type: 'partida_online', villacuervosPlayId: 7 }))).toBeUndefined();
    expect(modoDeAsistencia(ritual({ type: 'partida_online', villacuervosPlayId: 7, signupsInLaSecta: true }))).toBe('inscripcion');
    expect(modoDeAsistencia(ritual())).toBe('intencion');
    expect(modoDeAsistencia(ritual({ source: 'villacuervos' }))).toBeUndefined();
  });

  it('las partidas de Villacuervos llegan con sus listas en orden; sin fecha válida, no', () => {
    const play = { id: 8, slug: 's', name: 'Ajena', date: '2030-01-15T19:00:00Z', in_person: false,
      lists: [{ name: ' B ', order: 2, player_count: 1 }, { name: 'A', order: 1, max_players: 5, player_count: 0 }] };
    expect(listasDeInscripcion(play.lists as never).map((l) => l.name)).toEqual(['A', 'B']);
    expect(partidaAjena(play as never, 'https://v')).toMatchObject({ id: 'villacuervos-8', managedBy: 'villacuervos', link: 'https://v', source: 'villacuervos' });
    expect(partidaAjena({ ...play, date: 'no' } as never, '')).toBeNull();
  });
});

describe('convocar un ritual (models/rituales)', () => {
  const base = { type: 'partida_presencial', title: ' Partida ', startsAt: '2030-01-12T18:00:00Z' };

  it('limpia lo que llega y solo deja lo que tiene sentido para cada tipo', () => {
    expect(textoLimpio('  ')).toBeNull();
    const online = comprobarRitual({ ...base, type: 'partida_online', location: 'Bar', recurrenceDays: 7, maxPlayers: '10' }, true);
    expect(online).toMatchObject({ title: 'Partida', managedBy: 'secta', location: null, recurrenceDays: null, maxPlayers: 10, status: 'programado' });
    const jornada = comprobarRitual({ ...base, type: 'jornada', endsAt: '2030-01-13T18:00:00Z', scriptName: 'TB' }, true);
    expect(jornada).toMatchObject({ endsAt: '2030-01-13T18:00:00.000Z', scriptName: null });
  });

  it('una serie se repite cada tantos días o cada tantos meses, y no acaba antes de empezar', () => {
    expect(comprobarRitual({ ...base, recurrenceMonths: 1, recurrenceUntil: '2030-03-01' }, true)).toMatchObject({ recurrenceMonths: 1 });
    expect(() => comprobarRitual({ ...base, recurrenceDays: 7, recurrenceMonths: 1 }, true)).toThrow('no las dos cosas');
    expect(() => comprobarRitual({ ...base, recurrenceDays: 366 }, true)).toThrow('entre 1 y 365');
    expect(() => comprobarRitual({ ...base, recurrenceDays: 7, recurrenceUntil: '2030-01-01' }, true)).toThrow('antes de la primera');
  });

  it('el narrador indicado tiene que existir', () => {
    expect(() => comprobarRitual({ ...base, storytellerId: 'x' }, false)).toThrow('El narrador indicado no existe.');
    expect(comprobarRitual({ ...base, storytellerId: ' x ' }, true).storytellerId).toBe('x');
  });

  it('a Villacuervos solo van las online, y con dónde apuntarse si la inscripción se lleva aquí', () => {
    const online = comprobarRitual({ ...base, type: 'partida_online', description: 'Venid' }, true);
    expect(publicacionEnVillacuervos(online, 'https://aqui')).toMatchObject({
      text: 'Venid\n\nApúntate en <a href="https://aqui">la web de La Secta</a>.', in_person: false, public: true
    });
    expect(publicacionEnVillacuervos({ ...online, description: null }, undefined).text).toBeNull();
    expect(() => publicacionEnVillacuervos(comprobarRitual(base, true), undefined)).toThrow('Solo las partidas online');
  });
});

describe('apuntarse a un ritual (models/rituales)', () => {
  const abierta = ritual({ signupsEnabled: true, attendanceMode: 'intencion' });

  it('en una serie hay que decir a qué fecha, y que sea de la serie', () => {
    const serie = { ...abierta, recurrenceDays: 7, recurrenceUntil: '2030-02-01T00:00:00Z' };
    expect(repeticionAApuntarse(serie, '2030-01-19T18:00:00Z', AHORA)).toBe('2030-01-19T18:00:00.000Z');
    expect(() => repeticionAApuntarse(serie, undefined, AHORA)).toThrow('Indica a qué partida');
    expect(() => repeticionAApuntarse(serie, '2030-02-09T18:00:00Z', AHORA)).toThrow('no pertenece a la serie');
    expect(repeticionAApuntarse(abierta, 'lo que sea', AHORA)).toBe('');
  });

  it('la inscripción cierra al empezar; la intención de ir, al terminar', () => {
    const empezada = { ...abierta, startsAt: '2030-01-10T10:00:00Z', endsAt: '2030-01-10T20:00:00Z' };
    expect(repeticionAApuntarse(empezada, undefined, AHORA)).toBe('');
    expect(() => repeticionAApuntarse({ ...empezada, attendanceMode: 'inscripcion' }, undefined, AHORA)).toThrow('ya ha empezado');
  });

  it('no se apunta uno a lo cancelado ni a lo que se lleva en Villacuervos', () => {
    expect(() => repeticionAApuntarse({ ...abierta, status: 'cancelado' }, undefined, AHORA)).toThrow('El ritual está cancelado.');
    expect(() => repeticionAApuntarse(ritual({ villacuervosPlayId: 3 }), undefined, AHORA)).toThrow('se apunta uno en Villacuervos');
    expect(yaApuntado(abierta)).toBe('Ya habías dicho que quieres asistir.');
    expect(noApuntado({ ...abierta, attendanceMode: 'inscripcion' })).toBe('No estabas apuntado a esta partida.');
  });
});

describe('las fotos de un evento o partida presencial (models/rituales)', () => {
  it('solo los eventos y las partidas presenciales de La Secta llevan fotos, con un cupo por persona', () => {
    expect(admiteFotos(ritual({ type: 'jornada' }))).toBe(true);
    expect(admiteFotos(ritual())).toBe(true);
    expect(admiteFotos(ritual({ type: 'jornada', source: 'villacuervos' }))).toBe(false);
    expect(() => comprobarEventoConFotos(undefined)).toThrow('El ritual no existe.');
    expect(() => comprobarEventoConFotos(ritual({ type: 'partida_online' }))).toThrow('Solo los eventos y las partidas presenciales llevan fotos.');
    expect(() => comprobarCupoDeFotos(39, 1)).not.toThrow();
    expect(() => comprobarCupoDeFotos(39, 2)).toThrow('(llevas 39)');
  });

  it('en una serie, cada foto es de una repetición que cae dentro de la serie', () => {
    const serie = ritual({ recurrenceDays: 7, recurrenceUntil: '2030-03-01T00:00:00Z' });
    expect(repeticionDeLasFotos(ritual(), undefined)).toBeUndefined();
    expect(repeticionDeLasFotos(serie, '2030-01-19T18:00:00Z')).toBe('2030-01-19T18:00:00.000Z');
    expect(() => repeticionDeLasFotos(serie, undefined)).toThrow('Indica de qué partida');
    expect(() => repeticionDeLasFotos(serie, '2030-04-01T18:00:00Z')).toThrow('no pertenece a la serie');
  });

  it('la borra quien la subió o quien organiza', () => {
    const foto = { uploadedBy: 'ana' } as RitualPhotoDto;
    expect(puedeBorrarFoto(foto, 'ana', false)).toBe(true);
    expect(puedeBorrarFoto(foto, 'bea', true)).toBe(true);
    expect(puedeBorrarFoto(foto, 'bea', false)).toBe(false);
  });
});
