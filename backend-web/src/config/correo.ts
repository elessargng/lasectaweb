/** Cómo se envían los correos (Resend). */
export interface ConfigCorreo {
  /** La clave de Resend (RESEND_API_KEY), o null si no hay: entonces los correos se escriben en la consola. */
  claveApi: string | null;
  /** El remitente (EMAIL_FROM). */
  remitente: string;
}

/** Lo lee del entorno; la clave de ejemplo (re_xxxxxxxxx) cuenta como si no hubiera. */
export function leerConfigCorreo(env: NodeJS.ProcessEnv = process.env): ConfigCorreo {
  const clave = env.RESEND_API_KEY;
  return {
    claveApi: clave && clave !== 're_xxxxxxxxx' ? clave : null,
    remitente: env.EMAIL_FROM || 'onboarding@resend.dev',
  };
}
