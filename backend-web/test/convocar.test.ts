import { describe, expect, it } from 'vitest';
import type { RitualDto } from '../src/dto/rituales/RitualDto';
import type { UserDto } from '../src/dto/usuarios/UserDto';
import type { NuevoRitualDto } from '../src/dto/rituales/NuevoRitualDto';
import type { RitualInputDto } from '../src/dto/rituales/RitualInputDto';
import type { IRitualRepository } from '../src/interfaces/repositories/rituales/IRitualRepository';
import type { IRitualSignupRepository } from '../src/interfaces/repositories/rituales/IRitualSignupRepository';
import type { IUserRepository } from '../src/interfaces/repositories/usuarios/IUserRepository';
import type { FotosRitual } from '../src/services/rituales/FotosRitual';
import type { VillacuervosService } from '../src/services/villacuervos/VillacuervosService';
import { RitualService } from '../src/services/rituales/RitualService';

/** Rituales en memoria. «ana» y «bea», sin rol; «narra», narradora; «admin», administradora. */
function montar() {
  const roles: Record<string, UserDto['roles']> = { narra: ['narrador'], admin: ['admin'] };
  const usuarios = ['ana', 'bea', 'narra', 'admin'].map(
    (id) => ({ id, username: id, roles: roles[id] ?? [], isConfirmed: true }) as unknown as UserDto
  );
  const guardados = new Map<string, RitualDto>();
  const rituales = {
    findById: async (id: string) => (guardados.has(id) ? { ...guardados.get(id)! } : undefined),
    create: async ({ villacuervos: _v, ...ritual }: NuevoRitualDto) =>
      void guardados.set(ritual.id, { ...ritual, createdAt: '', status: 'programado', source: 'secta' } as RitualDto),
    update: async (id: string, input: RitualInputDto) => void guardados.set(id, { ...guardados.get(id)!, ...input } as RitualDto),
    delete: async (id: string) => void guardados.delete(id)
  } as unknown as IRitualRepository;
  const usuariosRepo = {
    findById: async (id: string) => usuarios.find((u) => u.id === id),
    listAll: async () => usuarios
  } as unknown as IUserRepository;
  const inscripciones = { listForRituals: async () => new Map() } as unknown as IRitualSignupRepository;
  const fotos = { adjuntar: async (r: RitualDto[]) => r, borrarDelRitual: async () => {} } as unknown as FotosRitual;
  const servicio = new RitualService(rituales, usuariosRepo, {} as VillacuervosService, inscripciones, fotos);
  const evento = { type: 'jornada', title: 'Jornadas Sectarias', startsAt: '2099-02-26T15:00:00Z' };
  return { servicio, guardados, evento };
}

describe('convocar rituales', () => {
  it('cualquier persona registrada convoca partidas y eventos', async () => {
    const { servicio, evento } = montar();
    const creado = await servicio.create('ana', evento);
    expect(creado).toMatchObject({ title: 'Jornadas Sectarias', createdBy: 'ana' });
    await servicio.create('ana', { type: 'partida_presencial', title: 'Partida', startsAt: '2099-03-01T18:00:00Z' });
    expect((await servicio.listStorytellers('ana')).map((s) => s.id)).toEqual(['narra']);
  });

  it('una cuenta que no existe no convoca', async () => {
    const { servicio, evento } = montar();
    await expect(servicio.create('nadie', evento)).rejects.toThrow('Usuario no encontrado.');
  });

  it('lo cambia y lo cancela quien lo convocó, o un narrador o administrador; nadie más', async () => {
    const { servicio, guardados, evento } = montar();
    const { id } = await servicio.create('ana', evento);
    await expect(servicio.update('bea', id, { ...evento, title: 'Otro' })).rejects.toThrow('Acceso denegado');
    await expect(servicio.delete('bea', id)).rejects.toThrow('Acceso denegado');

    await servicio.update('ana', id, { ...evento, title: 'Jornadas de febrero' });
    await servicio.update('narra', id, { ...evento, title: 'Jornadas de La Secta' });
    expect(guardados.get(id)?.title).toBe('Jornadas de La Secta');

    await servicio.delete('admin', id);
    expect(guardados.has(id)).toBe(false);
    await expect(servicio.delete('ana', id)).rejects.toThrow('El ritual no existe.');
  });
});
