/** La configuración de las sesiones: el secreto con el que se firman y comprueban los tokens. */
export interface ConfigAuth {
  secreto: string;
}

/**
 * La configuración de las sesiones, del entorno (JWT_SECRET). Sin secreto no se
 * arranca: con uno por defecto, cualquiera podría firmarse una sesión válida.
 */
export function leerConfigAuth(): ConfigAuth {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) throw new Error('[ENV] Falta JWT_SECRET en el .env: sin él no se pueden firmar ni comprobar las sesiones.');
  return { secreto };
}
