/** La dirección de la web (VITE_CLIENT_URL), sin la barra final: a ella llevan los enlaces de los correos. */
export function urlDelCliente(env: NodeJS.ProcessEnv = process.env): string {
  const url = env.VITE_CLIENT_URL || 'http://localhost:5173';
  return url.endsWith('/') ? url.slice(0, -1) : url;
}
