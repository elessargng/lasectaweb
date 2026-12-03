import { leerConfigPersonajes } from './config/personajes';
import { TareaProgramada } from './infra/TareaProgramada';
import { seedAdminUser } from './infra/semillas/seeder';
import { seedCodice } from './infra/semillas/codiceSeeder';
import { UserRepository } from './repositories/UserRepository';
import { CodiceRepository } from './repositories/CodiceRepository';
import { UserService } from './services/UserService';
import { VigilanteService } from './services/VigilanteService';
import { PlazaVigilanteService } from './services/PlazaVigilanteService';
import { SincronizacionCatalogoService } from './services/comun/SincronizacionCatalogoService';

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

  // El vigilante de las partidas de Villacuervos
  new VigilanteService().start();
  // El Códice fundacional y el vigilante de La Plaza
  await seedCodice(new CodiceRepository());
  new PlazaVigilanteService().start();

  // El catálogo: una vez por semana y, al arrancar, lo que esté caducado o no haya
  const catalogo = new SincronizacionCatalogoService();
  new TareaProgramada('SincronizacionPersonajes', leerConfigPersonajes().cronSincronizacion, () =>
    catalogo.sincronizar(false),
  ).iniciar();
  void catalogo.sincronizar(true);
}
