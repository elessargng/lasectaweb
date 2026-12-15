import { describe, expect, it } from 'vitest';
import { Comprobacion } from '../src/models/validacion/Comprobacion';

class NoVacio extends Comprobacion<string> {
  protected error(valor: string): string | null {
    return valor ? null : 'Está vacío.';
  }
}

class Corto extends Comprobacion<string> {
  protected error(valor: string): string | null {
    return valor.length <= 3 ? null : 'Es demasiado largo.';
  }
}

class SinEspacios extends Comprobacion<string> {
  protected error(valor: string): string | null {
    return valor.includes(' ') ? 'Lleva espacios.' : null;
  }
}

describe('Comprobacion', () => {
  it('sola: su error, o ninguno', () => {
    expect(new NoVacio().comprobar('').errores).toEqual(['Está vacío.']);
    expect(new NoVacio().comprobar('a').errores).toEqual([]);
  });

  it('encadenadas: se hacen todas y se juntan los errores, en orden', () => {
    const todas = () => new NoVacio().y(new Corto()).y(new SinEspacios());
    expect(todas().comprobar('a b c').errores).toEqual(['Es demasiado largo.', 'Lleva espacios.']);
    expect(todas().comprobar('abc').errores).toEqual([]);
  });
});
