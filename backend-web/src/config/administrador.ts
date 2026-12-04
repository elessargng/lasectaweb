/** La cuenta de administración inicial, tal como la da el entorno. */
export interface ConfigAdministrador {
  username: string;
  password: string;
  email: string;
  realName: string;
}

/** ADMIN_USERNAME y ADMIN_PASSWORD (y, si se dan, ADMIN_EMAIL y ADMIN_REAL_NAME); null si falta alguno de los dos primeros. */
export function leerConfigAdministrador(env: NodeJS.ProcessEnv = process.env): ConfigAdministrador | null {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD) return null;
  return {
    username: env.ADMIN_USERNAME,
    password: env.ADMIN_PASSWORD,
    email: env.ADMIN_EMAIL || 'admin@lasecta.com',
    realName: env.ADMIN_REAL_NAME || 'Gran Inquisidor',
  };
}
