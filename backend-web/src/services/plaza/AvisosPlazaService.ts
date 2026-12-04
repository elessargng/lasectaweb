import type { UserDto } from '../../dto/usuarios/UserDto';
import { VerificationResult } from '../../models/plaza/plaza';
import { UserModel } from '../../models/usuarios/UserModel';
import { PropuestaModel } from '../../models/plaza/PropuestaModel';
import { UserRepository } from '../../repositories/sqlite/usuarios/UserRepository';
import { PlazaRepository } from '../../repositories/sqlite/plaza/PlazaRepository';
import type { IUserRepository } from '../../interfaces/repositories/usuarios/IUserRepository';
import type { IPlazaRepository } from '../../interfaces/repositories/plaza/IPlazaRepository';
import type { AnuncioResultadoDto } from '../../dto/plaza/AnuncioResultadoDto';
import { CorreoRepository } from '../../repositories/api/correo/CorreoRepository';
import type { ICorreoRepository } from '../../interfaces/repositories/correo/ICorreoRepository';
import { CorreoModel } from '../../models/correo/CorreoModel';
import { correoDeIncidencias, correosDeResultado } from '../../models/correo/correos';
import { urlDelCliente } from '../../config/cliente';
import { recibeAvisosDelVigilante } from '../../models/usuarios/roles';

/** Los avisos de La Plaza a la comunidad, por correo. */
export class AvisosPlazaService {
  private readonly usuarios: UserModel;
  private readonly propuestas: PropuestaModel;
  private readonly correos: CorreoModel;

  constructor(
    usuarios: IUserRepository = new UserRepository(),
    plaza: IPlazaRepository = new PlazaRepository(),
    correos: ICorreoRepository = new CorreoRepository(),
  ) {
    this.usuarios = new UserModel(usuarios);
    this.propuestas = new PropuestaModel(plaza);
    this.correos = new CorreoModel(correos);
  }

  private async alcanzables(): Promise<UserDto[]> {
    return (await this.usuarios.todos()).filter((u: UserDto) => u.isConfirmed && !!u.email);
  }

  /**
   * El resultado de cada votación se anuncia a toda la comunidad: cada buzón
   * guarda una copia de la huella final que el servidor no puede tocar.
   */
  async anunciarResultado(resultado: AnuncioResultadoDto): Promise<void> {
    const usuarios = await this.alcanzables();
    const destinatarios = usuarios.map((u) => ({ email: u.email, receivesAlerts: recibeAvisosDelVigilante(u) }));
    // Si falla, se lanza: quien lo anuncia lo reintenta
    for (const correo of correosDeResultado(destinatarios, resultado, urlDelCliente())) await this.correos.enviar(correo);
  }

  /**
   * El aviso de integridad llega siempre a quienes administran, y además a toda
   * persona que lo active en su perfil: un aviso que solo llega a una persona se
   * puede silenciar sin que se note. La incidencia, además, queda a la vista en
   * la verificación pública de cada votación y del Códice.
   */
  async avisarIncidencias(problemas: VerificationResult[]): Promise<void> {
    const destinatarios = (await this.alcanzables()).filter(recibeAvisosDelVigilante).map((u) => u.email);
    const incidencias = await Promise.all(
      problemas.map(async (p) => {
        const propuesta = await this.propuestas.buscar(p.proposalId);
        return { proposalId: p.proposalId, title: propuesta?.title, problem: p.problem };
      }),
    );
    try {
      await this.correos.enviar(correoDeIncidencias(destinatarios, incidencias, urlDelCliente()));
    } catch (err) {
      console.error('[MAILER] Error al enviar el aviso de integridad de La Plaza:', err);
    }
  }
}
