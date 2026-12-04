import { seedAdminUser } from './infra/semillas/seeder';
import { UserRepository } from './repositories/sqlite/web/usuarios/UserRepository';
import { UserService } from './services/web/usuarios/UserService';
import { CodiceService } from './services/web/codice/CodiceService';
import { PlazaVigilanteService } from './services/web/plaza/PlazaVigilanteService';

/** Lo que se hace al arrancar (con la base de datos ya abierta) y lo que se repite después. */
export async function arrancarTareas(): Promise<void> {
  // El administrador inicial, si está configurado
  await seedAdminUser(new UserRepository());

  // Los registros sin confirmar caducan a las 24 h: se barren al arrancar y
  // cada hora (además de justo antes de registrar, entrar o recuperar).
  const usuarios = new UserService();
  const purgarRegistros = () =>
    usuarios.purgeExpiredRegistrations().catch((err) => console.error('Error al purgar registros caducados:', err));
  await purgarRegistros();
  setInterval(purgarRegistros, 60 * 60 * 1000).unref();

  // El Códice fundacional y el vigilante de La Plaza
  await new CodiceService().cargarFundacional();
  new PlazaVigilanteService().start();
}
