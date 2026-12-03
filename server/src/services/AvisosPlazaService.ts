import { User } from '../models/User';
import { VerificationResult } from '../models/plaza';
import { UserRepository } from '../repositories/UserRepository';
import { PlazaRepository } from '../repositories/PlazaRepository';
import { sendPlazaIntegrityAlert, sendPlazaResultAnnouncement, type PlazaResultAnnouncement } from '../infra/mailer';

/** Recibe los avisos del vigilante: siempre quien administra, y quien los active. */
const recibeAvisos = (u: User) => !!u.vigilanteAlerts || u.roles.includes('admin');

/** Los avisos de La Plaza a la comunidad, por correo. */
export class AvisosPlazaService {
  constructor(
    private usuarios = new UserRepository(),
    private plazaRepository = new PlazaRepository(),
  ) {}

  private async alcanzables(): Promise<User[]> {
    return (await this.usuarios.listAll()).filter((u: User) => u.isConfirmed && !!u.email);
  }

  /**
   * El resultado de cada votación se anuncia a toda la comunidad: cada buzón
   * guarda una copia de la huella final que el servidor no puede tocar.
   */
  async anunciarResultado(resultado: PlazaResultAnnouncement): Promise<void> {
    const usuarios = await this.alcanzables();
    await sendPlazaResultAnnouncement(
      usuarios.map((u) => ({ email: u.email, receivesAlerts: recibeAvisos(u) })),
      resultado,
    );
  }

  /**
   * El aviso de integridad llega siempre a quienes administran, y además a toda
   * persona que lo active en su perfil: un aviso que solo llega a una persona se
   * puede silenciar sin que se note. La incidencia, además, queda a la vista en
   * la verificación pública de cada votación y del Códice.
   */
  async avisarIncidencias(problemas: VerificationResult[]): Promise<void> {
    const destinatarios = (await this.alcanzables()).filter(recibeAvisos).map((u) => u.email);
    const incidencias = await Promise.all(
      problemas.map(async (p) => {
        const propuesta = await this.plazaRepository.findProposalById(p.proposalId);
        return { proposalId: p.proposalId, title: propuesta?.title, problem: p.problem };
      }),
    );
    await sendPlazaIntegrityAlert(destinatarios, incidencias);
  }
}
