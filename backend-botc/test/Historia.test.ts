import { describe, expect, it, vi } from 'vitest';
import { leerConfigHistoria } from '../src/config/historia';
import { Historia } from '../src/models/partida/Historia';

describe('Historia', () => {
  it('hace el paso y devuelve lo que devuelva; mientras, está en curso', () => {
    const historia = new Historia();
    expect(historia.enCurso()).toBe(false);
    const dentro = historia.hacer('p1', 'dia:nominar', () => historia.enCurso());
    expect(dentro).toBe(true);
    expect(historia.enCurso()).toBe(false);
  });

  it('un paso dentro de otro es parte de él; si falla, se cierra igual', () => {
    const historia = new Historia();
    historia.hacer('p1', 'fase:irANoche', () => {
      historia.hacer('sistema', 'dia:votacion', () => undefined);
      expect(historia.enCurso()).toBe(true);
    });
    expect(() => historia.hacer('p1', 'grimorio:vida', () => {
      throw new Error('falla');
    })).toThrow('falla');
    expect(historia.enCurso()).toBe(false);
  });
});

/** Una historia con una parte que siempre dice que ha cambiado algo sin apuntarlo. */
function conCambioSinHecho(historia: Historia): () => void {
  let valor = 0;
  historia.registrar<number>('parte', { instantanea: () => valor, restaurar: (v) => (valor = v), cambioSinHecho: () => 'algo' });
  return () => historia.hacer('p1', 'prueba', () => (valor += 1));
}

describe('el guardarraíl de la Historia', () => {
  it('si no se dice otra cosa, un cambio sin apuntar falla', () => {
    expect(conCambioSinHecho(new Historia())).toThrow('[Historia] «prueba» ha cambiado algo sin apuntarlo en el diario.');
  });

  it('con «avisa» lo dice en la consola y sigue; con «calla», ni eso', () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    conCambioSinHecho(new Historia('avisa'))();
    expect(consola).toHaveBeenCalledWith('[Historia] «prueba» ha cambiado algo sin apuntarlo en el diario.');
    consola.mockClear();
    conCambioSinHecho(new Historia('calla'))();
    expect(consola).not.toHaveBeenCalled();
    consola.mockRestore();
  });

  it('del entorno: en producción calla, en los tests falla y en desarrollo avisa', () => {
    expect(leerConfigHistoria({ NODE_ENV: 'production' }).cambioSinHecho).toBe('calla');
    expect(leerConfigHistoria({ NODE_ENV: 'test' }).cambioSinHecho).toBe('falla');
    expect(leerConfigHistoria({}).cambioSinHecho).toBe('avisa');
  });
});
