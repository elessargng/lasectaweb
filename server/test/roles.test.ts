import { describe, expect, it, vi } from 'vitest';
import { falso } from '@lasecta/backend-comun/pruebas/falso';
import { VillacuervosService } from '../src/services/web/villacuervos/VillacuervosService';
import type { IVillacuervosRepository } from '@lasecta/backend-comun/interfaces/repositories/IVillacuervosRepository';
import type { IUserRepository } from '../src/interfaces/repositories/web/usuarios/IUserRepository';
import {
  esAdmin, esNarrador, organiza, problemaAlCambiarRoles, recibeAvisosDelVigilante, veLasCuentas,
} from '../src/models/web/usuarios/roles';

const con = (...roles: string[]) => ({ roles });

describe('los roles de las cuentas (models/web/usuarios/roles)', () => {
  it('sin cuenta o sin roles no se es nada', () => {
    for (const nadie of [undefined, null, {}, con()]) {
      expect([esAdmin(nadie), esNarrador(nadie), organiza(nadie), veLasCuentas(nadie)]).toEqual([false, false, false, false]);
    }
  });

  it('organizan narradores y administración; ven las cuentas también quienes editan', () => {
    expect([organiza(con('narrador')), organiza(con('admin')), organiza(con('editor'))]).toEqual([true, true, false]);
    expect([veLasCuentas(con('editor')), veLasCuentas(con('narrador')), veLasCuentas(con('admin'))]).toEqual([true, true, true]);
  });

  it('los avisos del vigilante llegan a quien administra y a quien los activa', () => {
    expect(recibeAvisosDelVigilante({ roles: ['admin'] })).toBe(true);
    expect(recibeAvisosDelVigilante({ roles: ['narrador'], vigilanteAlerts: true })).toBe(true);
    expect(recibeAvisosDelVigilante({ roles: ['narrador'], vigilanteAlerts: false })).toBe(false);
  });

  it('cambian roles quienes organizan, pero el de administración solo lo toca quien administra', () => {
    const cambio = (actuales: string[], nuevos: string[]) => ({ actuales, nuevos });
    expect(problemaAlCambiarRoles(con('editor'), cambio([], ['editor']))).toBe('No tienes permisos para modificar roles.');
    expect(problemaAlCambiarRoles(con('narrador'), cambio([], ['editor', 'narrador']))).toBeNull();
    expect(problemaAlCambiarRoles(con('narrador'), cambio([], ['admin']))).toMatch('no pueden asignar ni revocar');
    expect(problemaAlCambiarRoles(con('narrador'), cambio(['admin'], []))).toMatch('no pueden asignar ni revocar');
    expect(problemaAlCambiarRoles(con('narrador'), cambio(['admin'], ['admin', 'editor']))).toBeNull();
    expect(problemaAlCambiarRoles(con('admin'), cambio(['admin'], []))).toBeNull();
  });
});

describe('publicar en Villacuervos', () => {
  it('apuntan partidas quienes organizan (también la administración); los demás no', async () => {
    vi.stubEnv('VILLACUERVOS_CULT_SLUG', 'la-secta');
    const publicadas: string[] = [];
    const cuentas: Record<string, string[]> = { ana: ['admin'], nora: ['narrador'], eddy: ['editor'] };
    const servicio = new VillacuervosService(
      falso<IVillacuervosRepository>({ createPlay: async (culto) => (publicadas.push(culto), {} as never) }),
      falso<IUserRepository>({ findById: async (id: string) => (cuentas[id] ? ({ id, roles: cuentas[id] } as never) : undefined) }),
    );
    await servicio.createPlay('ana', {} as never);
    await servicio.createPlay('nora', {} as never);
    await expect(servicio.createPlay('eddy', {} as never)).rejects.toThrow('Acceso denegado');
    await expect(servicio.createPlay('nadie', {} as never)).rejects.toThrow('Usuario no encontrado');
    expect(publicadas).toEqual(['la-secta', 'la-secta']);
    vi.unstubAllEnvs();
  });
});
