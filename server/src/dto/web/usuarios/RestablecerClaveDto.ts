/** Un enlace para restablecer la contraseña: de quién es, la huella de su token y hasta cuándo vale. */
export interface RestablecerClaveDto {
  userId: string;
  tokenHash: string;
  expires: Date;
}
