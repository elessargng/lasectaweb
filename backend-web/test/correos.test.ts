import { describe, expect, it } from 'vitest';
import { correoDeConfirmacion, correoDeIncidencias, correosDeResultado, escaparHtml } from '../src/models/correo/correos';
import { administradorAlDia, administradorNuevo } from '../src/models/usuarios/cuenta';
import type { AnuncioResultadoDto } from '../src/dto/plaza/AnuncioResultadoDto';
import type { UserDto } from '../src/dto/usuarios/UserDto';

const WEB = 'https://web.test';

describe('los correos (models/correo/correos)', () => {
  it('lo que escribe la gente va escapado en el HTML', () => {
    expect(escaparHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    const correo = correoDeConfirmacion({ email: 'a@x.test', username: '<b>pepe</b>' }, 'tok', WEB);
    expect(correo.html).toContain('&lt;b&gt;pepe&lt;/b&gt;');
    expect(correo.html).not.toContain('<b>pepe</b>');
  });

  it('la confirmación va a su cuenta y lleva el enlace, también en el texto (el que se ve en la consola sin Resend)', () => {
    const correo = correoDeConfirmacion({ email: 'a@x.test', username: 'pepe' }, 'tok', WEB);
    expect(correo.para).toEqual(['a@x.test']);
    expect(correo.texto).toContain(`${WEB}/confirmar?token=tok`);
    expect(correo.html).toContain(`${WEB}/confirmar?token=tok`);
  });

  it('las incidencias van a quienes se dice, con un enlace a cada votación', () => {
    const correo = correoDeIncidencias(['a@x.test', 'b@x.test'], [{ proposalId: 'p 1', title: 'Una' }], WEB);
    expect(correo.para).toEqual(['a@x.test', 'b@x.test']);
    expect(correo.html).toContain(`${WEB}/plaza/p%201`);
    expect(correo.texto).toContain('"Una": La comprobación no ha superado la verificación.');
  });

  describe('el anuncio de un resultado', () => {
    const resultado: AnuncioResultadoDto = {
      proposalId: 'p1', title: 'Votación', outcome: 'aprobada', closedAt: new Date('2026-01-01T00:00:00Z'),
      si: 3, no: 1, participantes: 4, finalHash: 'huella', verified: true,
    };

    it('uno para quien ya recibe los avisos del vigilante y otro, con la invitación, para el resto', () => {
      const correos = correosDeResultado(
        [{ email: 'a@x.test', receivesAlerts: true }, { email: 'b@x.test', receivesAlerts: false }, { email: 'c@x.test', receivesAlerts: true }],
        resultado,
        WEB,
      );
      expect(correos.map((c) => c.para)).toEqual([['a@x.test', 'c@x.test'], ['b@x.test']]);
      expect(correos[0].texto).not.toContain('actívalos en tu perfil');
      expect(correos[1].texto).toContain(`actívalos en tu perfil: ${WEB}/profile`);
      expect(correos.every((c) => c.asunto === 'La Plaza · Aprobada: Votación' && c.texto.includes('Huella final: huella'))).toBe(true);
    });

    it('sin nadie en un grupo, no hay correo para él', () => {
      expect(correosDeResultado([{ email: 'a@x.test', receivesAlerts: false }], resultado, WEB)).toHaveLength(1);
      expect(correosDeResultado([], resultado, WEB)).toEqual([]);
    });
  });
});

describe('la cuenta de administración inicial (models/usuarios/cuenta)', () => {
  const admin = { username: 'jefa', email: 'jefa@x.test', realName: 'La Jefa' };

  it('nueva: confirmada y con el rol de administración', () => {
    const cuenta = administradorNuevo(admin, 'hash', 1000);
    expect(cuenta).toMatchObject({ id: 'admin-1000', username: 'jefa', email: 'jefa@x.test', realName: 'La Jefa', passwordHash: 'hash', isConfirmed: true, roles: ['admin'] });
    expect(cuenta.createdAt).toEqual(new Date(1000));
  });

  it('si ya existía, se pone al día con el entorno y conserva lo demás', () => {
    const existente = { id: '7', username: 'jefa', email: 'vieja@x.test', realName: 'Vieja', passwordHash: 'h0', isConfirmed: false, roles: ['narrador'], telegramUsername: 'tg' } as UserDto;
    expect(administradorAlDia(existente, admin, 'hash')).toEqual({ ...existente, email: 'jefa@x.test', realName: 'La Jefa', passwordHash: 'hash', isConfirmed: true, roles: ['admin'] });
  });
});
