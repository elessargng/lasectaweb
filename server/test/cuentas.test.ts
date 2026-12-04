import { describe, expect, it } from 'vitest';
import { cambiosDePerfil, confirmacion, cuentaNueva, cuentaPublica, duracionDeSesion, enlaceDeRestablecerVale, problemaAlEntrar } from '../src/models/web/usuarios/cuenta';
import { problemaAlSolicitar, resolver, rolesTrasAprobar, solicitudNueva } from '../src/models/web/usuarios/solicitudesRol';
import { fotoPorGuardar } from '../src/models/web/usuarios/fotoPerfil';
import type { UserDto } from '../src/dto/web/usuarios/UserDto';

const AHORA = Date.parse('2030-01-10T12:00:00Z');
const datos = { username: 'ana', email: 'ana@x', realName: 'Ana', profilePicture: '/a.png' } as Parameters<typeof cuentaNueva>[0];
const nueva = () => cuentaNueva(datos, { id: '1', profilePicture: '/a.png', passwordHash: 'h', confirmationToken: 't', ahora: AHORA });

describe('las cuentas (models/web/usuarios/cuenta)', () => {
  it('una cuenta nueva no está confirmada, no tiene roles y su enlace caduca a las 24 h', () => {
    const cuenta = nueva();
    expect(cuenta).toMatchObject({ isConfirmed: false, roles: [], confirmationToken: 't' });
    expect(cuenta.confirmationTokenExpires!.getTime() - AHORA).toBe(24 * 3600 * 1000);
    expect(problemaAlEntrar(cuenta)).toMatch('confirma tu correo');
    expect(confirmacion(cuenta, new Date(AHORA))).toBe('confirmar');
    expect(confirmacion(cuenta, new Date(AHORA + 25 * 3600 * 1000))).toBe('caducada');
    expect(confirmacion({ ...cuenta, isConfirmed: true }, new Date(AHORA))).toBe('ya');
  });

  it('lo que sale del servidor no lleva la contraseña ni los tokens', () => {
    const publica = cuentaPublica({ ...nueva(), passwordResetTokenHash: 'x' });
    expect(publica).not.toHaveProperty('passwordHash');
    expect(publica).not.toHaveProperty('confirmationToken');
    expect(publica).not.toHaveProperty('passwordResetTokenHash');
    expect(publica.username).toBe('ana');
  });

  it('cada cual cambia de su perfil solo lo suyo, nunca sus roles ni la confirmación', () => {
    expect(cambiosDePerfil({ realName: 'A', roles: ['admin'], isConfirmed: true, vigilanteAlerts: 'sí' as never } as Partial<UserDto>))
      .toEqual({ realName: 'A', vigilanteAlerts: false });
  });

  it('la sesión dura un día, o 30 con «Recordarme»; el enlace de restablecer, hasta su hora', () => {
    expect(duracionDeSesion(false)).toBe('1d');
    expect(duracionDeSesion(true)).toBe('30d');
    const conEnlace = { ...nueva(), passwordResetExpires: new Date(AHORA) };
    expect(enlaceDeRestablecerVale(conEnlace, new Date(AHORA))).toBe(true);
    expect(enlaceDeRestablecerVale(conEnlace, new Date(AHORA + 1))).toBe(false);
    expect(enlaceDeRestablecerVale(undefined, new Date(AHORA))).toBe(false);
  });

  it('la foto: un avatar de la web se guarda como viene; una imagen se comprueba', () => {
    expect(fotoPorGuardar('/avatares/1.png')).toBeNull();
    expect(() => fotoPorGuardar('data:image/png;base64,AAAA')).toThrow('no es válida');
  });
});

describe('las solicitudes de rol (models/web/usuarios/solicitudesRol)', () => {
  const ana = { ...nueva(), roles: ['narrador'] } as UserDto;
  const pendiente = solicitudNueva('r', '1', 'editor', new Date(AHORA));

  it('no se pide un rol que ya se tiene, ni dos veces a la vez', () => {
    expect(problemaAlSolicitar(ana, 'narrador', [])).toBe('Ya posees el rol de narrador.');
    expect(problemaAlSolicitar(ana, 'editor', [pendiente])).toBe('Ya tienes una solicitud pendiente para ser editor.');
    expect(problemaAlSolicitar(ana, 'editor', [{ ...pendiente, status: 'rejected' }])).toBeNull();
  });

  it('una pendiente se aprueba o se rechaza una vez; aprobada, suma el rol si no lo tenía', () => {
    expect(resolver(pendiente, true).status).toBe('approved');
    expect(() => resolver({ ...pendiente, status: 'rejected' }, true)).toThrow('ya ha sido resuelta');
    expect(rolesTrasAprobar(['narrador'], 'editor')).toEqual(['narrador', 'editor']);
    expect(rolesTrasAprobar(['editor'], 'editor')).toBeNull();
  });
});
