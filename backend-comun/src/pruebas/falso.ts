/**
 * Un falso de una interfaz con solo lo que usa la prueba: si el código llama a
 * otra cosa, falla diciendo qué le falta (en lugar de un «undefined is not a function»).
 */
export function falso<T extends object>(parcial: Partial<T>): T {
  return new Proxy(parcial, {
    get(objeto, clave) {
      if (clave in objeto || typeof clave === 'symbol' || clave === 'then') return Reflect.get(objeto, clave);
      return () => {
        throw new Error(`El falso no tiene ${clave}`);
      };
    },
  }) as T;
}
