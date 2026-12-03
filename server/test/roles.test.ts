import { describe, expect, it } from 'vitest';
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
