import type { CorreoDto } from '../../../dto/correo/CorreoDto';

/** El envío de correos. Hoy es Resend; quien lo usa no lo sabe. */
export interface ICorreoRepository {
  /** Envía el correo a cada destinatario por separado; lanza un error si el envío falla, para poder reintentarlo. */
  enviar(correo: CorreoDto): Promise<void>;
}
