import { describe, expect, it } from 'vitest';
import { CUENTA_VIGENTE_MS, CuentaRepository } from '../../src/repositories/api/botc/cuentas/CuentaRepository';
import { conCuentas, jugadoresPublicos } from '../../src/models/botc/estadisticas/estadisticas';
import type { CuentaDto } from '../../src/dto/botc/cuentas/CuentaDto';
import type { PartidaGuardadaDto } from '../../src/dto/botc/estadisticas/PartidaGuardadaDto';
import type { ParticipanteGuardadoDto } from '../../src/dto/botc/estadisticas/ParticipanteGuardadoDto';

const cuenta = (userId: string, estadisticasPublicas = true): CuentaDto => ({ userId, username: userId, profilePicture: null, estadisticasPublicas });

/** Una web de mentira: contesta las cuentas que tiene y apunta lo que le piden. */
function web(cuentas: CuentaDto[]) {
  const pedidas: string[][] = [];
  const hacerFetch = (async (url: string) => {
    const ids = new URL(url).searchParams.get('ids')!.split(',');
    pedidas.push(ids);
    return { ok: true, status: 200, json: async () => cuentas.filter((c) => ids.includes(c.userId)) };
  }) as unknown as typeof fetch;
  return { pedidas, hacerFetch };
}

describe('las cuentas, de la API de la web', () => {
  it('las recuerda un rato, también las que no existen', async () => {
    const { pedidas, hacerFetch } = web([cuenta('ana'), cuenta('bea')]);
    let ahora = 0;
    const repo = new CuentaRepository('http://web/api', hacerFetch, () => ahora);
    expect(await repo.perfiles(['ana', 'nadie'])).toEqual([cuenta('ana')]);
    expect(await repo.perfiles(['ana', 'nadie', 'bea', 'bea'])).toEqual([cuenta('ana'), cuenta('bea')]);
    expect(pedidas).toEqual([['ana', 'nadie'], ['bea']]);
    ahora = CUENTA_VIGENTE_MS;
    await repo.perfiles(['ana']);
    expect(pedidas[pedidas.length - 1]).toEqual(['ana']);
  });

  it('las pide de 200 en 200', async () => {
    const { pedidas, hacerFetch } = web([]);
    await new CuentaRepository('http://web/api', hacerFetch).perfiles(Array.from({ length: 450 }, (_, i) => `u${i}`));
    expect(pedidas.map((p) => p.length)).toEqual([200, 200, 50]);
  });

  it('si la web falla, falla (y no recuerda nada)', async () => {
    const hacerFetch = (async () => ({ ok: false, status: 503 })) as unknown as typeof fetch;
    await expect(new CuentaRepository('http://web/api', hacerFetch).perfiles(['ana'])).rejects.toThrow('503');
  });
});

describe('las estadísticas con las cuentas', () => {
  it('cada participante, con su nombre y su avatar; quien ya no tiene cuenta no sale', () => {
    const participante = (userId: string) => ({ userId, papel: 'jugador', causas: [] }) as unknown as ParticipanteGuardadoDto;
    const partida = { partidaId: 'p', participantes: [participante('ana'), participante('borrada')] } as unknown as PartidaGuardadaDto;
    expect(conCuentas(partida, new Map([['ana', cuenta('ana', false)]])).participantes).toEqual([
      { userId: 'ana', username: 'ana', profilePicture: null, estadisticasPublicas: false, papel: 'jugador', causas: [] },
    ]);
  });

  it('los públicos: solo con las estadísticas públicas, por nombre sin mirar mayúsculas', () => {
    const cuentas = new Map([cuenta('bea'), cuenta('Ana'), cuenta('cris', false), cuenta('_x')].map((c) => [c.userId, c]));
    const jugadores = ['bea', 'Ana', 'cris', '_x', 'borrada'].map((userId) => ({ userId, partidas: 1 }));
    expect(jugadoresPublicos(jugadores, cuentas).map((j) => j.username)).toEqual(['_x', 'Ana', 'bea']);
  });
});
