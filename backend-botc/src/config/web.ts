/**
 * La dirección de la API de la web (WEB_API_URL, con /api), de la que Clocktower
 * online lee las cuentas y las imágenes públicas de la Biblioteca. Si no se dice, la
 * de este mismo servidor.
 */
export function urlApiWeb(): string {
  return (process.env.WEB_API_URL || `http://localhost:${process.env.PORT || 5000}/api`).replace(/\/+$/, '');
}
