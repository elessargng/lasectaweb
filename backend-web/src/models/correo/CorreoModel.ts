import type { CorreoDto } from '../../dto/correo/CorreoDto';
import type { ICorreoRepository } from '../../interfaces/repositories/correo/ICorreoRepository';

/** Los correos que manda la web (qué dicen, en correos.ts). */
export class CorreoModel {
  constructor(private readonly correos: ICorreoRepository) {}

  /** Lo envía a cada destinatario; lanza un error si falla. */
  enviar(correo: CorreoDto): Promise<void> {
    return this.correos.enviar(correo);
  }
}
