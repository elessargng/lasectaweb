import { describe, expect, it } from 'vitest';
import { CUENTA_VIGENTE_MS, CuentaRepository } from '../src/repositories/api/cuentas/CuentaRepository';
import { ImagenBibliotecaRepository } from '../src/repositories/api/sala/ImagenBibliotecaRepository';
import { conCuentas, jugadoresPublicos } from '../src/models/estadisticas/estadisticas';
import type { CuentaDto } from '../src/dto/cuentas/CuentaDto';
import type { PartidaGuardadaDto } from '../src/dto/estadisticas/PartidaGuardadaDto';
import type { ParticipanteGuardadoDto } from '../src/dto/estadisticas/ParticipanteGuardadoDto';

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

describe('las imágenes y los vídeos de la Biblioteca, de la API de la web', () => {
  /** Una web de mentira que contesta siempre lo mismo y apunta lo que le piden. */
  const web = (status: number, tipo: string | null, cuerpo = 'png') => {
    const pedidas: string[] = [];
    const hacerFetch = (async (url: string) => {
      pedidas.push(url);
      return new Response(cuerpo, { status, headers: tipo ? { 'content-type': tipo } : {} });
    }) as unknown as typeof fetch;
    return { pedidas, repo: new ImagenBibliotecaRepository('http://web/api', hacerFetch) };
  };

  it('la descarga sin sesión, con su id escapado', async () => {
    const { pedidas, repo } = web(200, 'image/png');
    expect((await repo.leerPublica('a/../b')).toString()).toBe('png');
    expect(pedidas).toEqual(['http://web/api/library/versions/a%2F..%2Fb/download?inline=true']);
  });

  it('un vídeo también vale', async () => {
    expect((await web(200, 'video/mp4', 'mp4').repo.leerPublica('v')).toString()).toBe('mp4');
  });

  it('si no está (o no es pública) o no es una imagen ni un vídeo, lo dice', async () => {
    await expect(web(404, 'application/json').repo.leerPublica('x')).rejects.toThrow('Ese documento no está en la parte pública de la Biblioteca.');
    await expect(web(200, 'text/plain').repo.leerPublica('x')).rejects.toThrow('Ese documento no es una imagen ni un vídeo.');
    const caida = new ImagenBibliotecaRepository('http://web/api', (async () => Promise.reject(new Error('ECONNREFUSED'))) as unknown as typeof fetch);
    await expect(caida.leerPublica('x')).rejects.toThrow('No se ha podido leer el documento de la Biblioteca.');
  });
});

describe('los roles, de la API de la web', () => {
  /** Una web de mentira: contesta el perfil de quien trae el token «bueno» y apunta lo que le piden. */
  const web = (status = 200, roles: unknown = ['admin']) => {
    const pedidas: { url: string; autorizacion: string | null }[] = [];
    const hacerFetch = (async (url: string, init?: RequestInit) => {
      const autorizacion = new Headers(init?.headers).get('authorization');
      pedidas.push({ url, autorizacion });
      if (autorizacion !== 'Bearer bueno') return new Response('{}', { status: 401 });
      return new Response(JSON.stringify({ username: 'ana', roles }), { status });
    }) as unknown as typeof fetch;
    return { pedidas, repo: new CuentaRepository('http://web/api', hacerFetch) };
  };

  it('se piden cada vez, con el token de quien pide', async () => {
    const { pedidas, repo } = web();
    expect(await repo.roles('bueno')).toEqual(['admin']);
    expect(await repo.roles('bueno')).toEqual(['admin']);
    expect(pedidas).toEqual([
      { url: 'http://web/api/auth/profile', autorizacion: 'Bearer bueno' },
      { url: 'http://web/api/auth/profile', autorizacion: 'Bearer bueno' },
    ]);
  });

  it('sin token, con uno que no vale o sin cuenta, no hay roles; si la web falla, falla', async () => {
    const { pedidas, repo } = web();
    expect(await repo.roles('')).toBeNull();
    expect(pedidas).toEqual([]);
    expect(await repo.roles('caducado')).toBeNull();
    expect(await web(404).repo.roles('bueno')).toBeNull();
    expect(await web(200, 'nada').repo.roles('bueno')).toEqual([]);
    await expect(web(500).repo.roles('bueno')).rejects.toThrow('500');
  });
});
