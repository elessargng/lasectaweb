import { Resend } from 'resend';
import type { CorreoDto } from '../../../dto/correo/CorreoDto';
import type { ICorreoRepository } from '../../../interfaces/repositories/correo/ICorreoRepository';
import { leerConfigCorreo, type ConfigCorreo } from '../../../config/correo';

/** Resend admite como mucho 100 correos por envío por lotes. */
const TAMANO_LOTE = 100;

/**
 * Los correos, por Resend. Sin clave (RESEND_API_KEY) no se envía nada: el correo
 * se escribe en la consola (así, en desarrollo, se ven los enlaces de confirmación).
 */
export class CorreoRepository implements ICorreoRepository {
  constructor(private readonly config: ConfigCorreo = leerConfigCorreo()) {}

  async enviar(correo: CorreoDto): Promise<void> {
    const { para, asunto, html, texto } = correo;
    if (para.length === 0) return;

    if (!this.config.claveApi) {
      console.log('\n==================================================');
      console.log(`📧 [CORREO - SIMULACIÓN RESEND] ${asunto}`);
      console.log(para.length === 1 ? `Para: ${para[0]}` : `Destinatarios: ${para.length}`);
      console.log(texto);
      console.log('Nota: Configura un RESEND_API_KEY real en .env para enviar correos reales.');
      console.log('==================================================\n');
      return;
    }

    const resend = new Resend(this.config.claveApi);
    const from = this.config.remitente;
    if (para.length === 1) {
      const { error } = await resend.emails.send({ from, to: para[0], subject: asunto, html, text: texto });
      if (error) throw new Error(`No se pudo enviar "${asunto}": ${error.message || 'error desconocido'} (${error.name || 'desconocido'})`);
      return;
    }
    // Por lotes y no con todos en el campo "to": así nadie ve las direcciones de los demás
    for (let i = 0; i < para.length; i += TAMANO_LOTE) {
      const lote = para.slice(i, i + TAMANO_LOTE);
      const { error } = await resend.batch.send(lote.map((to) => ({ from, to, subject: asunto, html, text: texto })));
      if (error) throw new Error(`No se pudo enviar "${asunto}": ${error.message ?? 'error desconocido'}`);
    }
  }
}
